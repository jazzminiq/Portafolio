import { useState, type CSSProperties } from "react";
import { labelInk, limaStops, routeInk, routePaper } from "./lima-map";
import type { Chapter, Lang } from "./chapters";
import { ArrowLeft, ArrowRight } from "lucide-react";

// Coordinates are in the 620 x 349 engraving, registered to actual windows.
const windows = [
  [570, 166],
  [548, 171],
  [534, 178],
  [496, 178],
  [480, 174],
  [461, 193],
  [445, 211],
  [420, 217],
  [404, 223],
  [358, 249],
  [570, 254],
  [550, 257],
  [531, 262],
  [497, 251],
  [481, 253],
  [461, 255],
  [445, 255],
  [420, 254],
  [405, 253],
  [357, 280],
  [574, 333],
  [550, 316],
  [532, 338],
  [498, 325],
  [480, 324],
  [464, 319],
  [444, 313],
  [420, 292],
  [405, 287],
  [386, 282],
  [337, 276],
  [327, 274],
  [315, 266],
  [337, 248],
  [327, 244],
  [316, 244],
  [289, 281],
  [282, 260],
  [271, 260],
  [266, 285],
];
function Windows() {
  return (
    <svg className="windows" viewBox="0 0 620 349" aria-hidden>
      <defs>
        <radialGradient id="halo">
          <stop stopColor="#ffbf60" stopOpacity=".85" />
          <stop offset=".4" stopColor="#ffa23d" stopOpacity=".57" />
          <stop offset="1" stopColor="#ec6510" stopOpacity="0" />
        </radialGradient>
      </defs>
      {windows.map(([x, y], i) => (
        <ellipse
          key={i}
          cx={x}
          cy={y}
          rx={i < 30 ? 6.2 : 3.4}
          ry={i < 30 ? 10 : 5.4}
          fill="url(#halo)"
          style={{
            opacity:
              "clamp(0, calc(var(--reveal) * 3.4 - " +
              ((i * 13) % 40) * 0.066 +
              "), .78)",
          }}
        />
      ))}
    </svg>
  );
}

const haugPhotos = Array.from({ length: 6 }, (_, index) => `/art/haug/${index + 1}.webp`);

function HaugAlbum({ lang }: { lang: Lang }) {
  const [photo, setPhoto] = useState(0);
  const count = haugPhotos.length;
  const en = lang === "en";
  const move = (direction: number) => setPhoto((index) => (index + direction + count) % count);

  return (
    <div className="haug-album" role="group" aria-label={en ? "Haug photo album" : "Álbum de Haug"}>
      <div className="haug-prints">
        <img src={haugPhotos[(photo + 1) % count]} className="haug-next-print" alt="" loading="lazy" />
        <img
          key={photo}
          src={haugPhotos[photo]}
          className="haug-current-print"
          alt={en ? "Photo from my time at Haug" : "Foto de mi etapa en Haug"}
          loading="lazy"
        />
      </div>
      <div className="haug-album-controls">
        <button type="button" onClick={() => move(-1)} aria-label={en ? "Previous photo" : "Foto anterior"}>
          <ArrowLeft aria-hidden="true" />
        </button>
        <span aria-live="polite">{photo + 1} / {count}</span>
        <button type="button" onClick={() => move(1)} aria-label={en ? "Next photo" : "Siguiente foto"}>
          <ArrowRight aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function Spread({
  item,
  active,
  lang,
  show,
}: {
  item: Chapter;
  active: boolean;
  lang: Lang;
  show: () => void;
}) {
  return (
    <section
      hidden
      className={"spread " + item.art + (item.right ? " verso" : "")}
      inert={!active}
      aria-label={item.heading}
    >
      <div className="plate" style={{ transformOrigin: item.focus + "% 54%" }}>
        <div
          className="engraving"
          style={{
            left: item.focus + "%",
            transform: "translateX(-" + item.focus + "%)",
          }}
        >
          {item.art !== "santa" && (
            <img
              src={"/art/" + item.art + ".webp"}
              decoding="async"
              fetchPriority={item.art === "valle-de-mala" ? "high" : "low"}
              alt=""
            />
          )}
          {item.art === "city" && <Windows />}
          {item.art === "sunrise" && (
            <svg className="signature" viewBox="0 0 620 349">
              <path
                pathLength="1"
                d="M84 279 C112 272 147 241 130 274 C111 310 85 285 130 279 Q144 277 152 266 L140 289 Q175 251 177 266 Q153 279 157 278 Q188 273 203 302"
              />
            </svg>
          )}
        </div>
      </div>
      <div className="wash" />
      <div className="specks" aria-hidden>
        {Array.from({ length: 18 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 31) % 97) + "%",
              top: ((i * 53) % 94) + "%",
              animationDelay: -i * 1.33 + "s",
              animationDuration: 8 + (i % 7) + "s",
            }}
          />
        ))}
      </div>
      {item.art === "santa" && <HaugAlbum lang={lang} />}
      <div className="copy">
        <small>{item.place}</small>
        <h2>{item.heading}</h2>
        <div className="rule" aria-hidden>
          ✦
        </div>
        <p>{item.body}</p>
        <button onClick={show}>
          {item.action}
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}

function Volume({ digital = false }: { digital?: boolean }) {
  return (
    <div className="volume">
      <div className={"pageblock " + (digital ? "circuits" : "")}>
        <img alt="" src={digital ? "/art/future.webp" : "/art/studio.webp"} />
      </div>
      <div className="binding">
        {!digital && <small>Mi camino</small>}
        <span>JV</span>
      </div>
    </div>
  );
}

export function Closing() {
  return (
    <div className="closing" hidden aria-hidden>
      <Volume />
    </div>
  );
}
export function Passages() {
  return (
    <div aria-hidden className="transitions">
      <div className="passage photograph" hidden>
        <Volume />
      </div>
      <div className="passage atlas" hidden>
        <div className="map">
          <svg viewBox="0 0 800 450">
            <image href="/art/atlas.webp" width="800" height="450" />
            {limaStops.slice(1).map((stop, index) => (
              <g
                key={stop.name}
                className="lima-route"
                style={{ "--start": 0.23 + index * 0.17 } as CSSProperties}
              >
                {[8, 4].map((width) => (
                  <path
                    key={width}
                    d={`M${limaStops[index].x} ${limaStops[index].y}L${stop.x} ${stop.y}`}
                    pathLength="1"
                    stroke={width === 8 ? routePaper : routeInk}
                    strokeWidth={width}
                  />
                ))}
              </g>
            ))}
            {limaStops.map((stop, index) => (
              <g
                key={stop.name}
                className="lima-stop"
                transform={`translate(${stop.x} ${stop.y})`}
                style={{ "--start": 0.17 + index * 0.17 } as CSSProperties}
              >
                <path d={stop.building} fill={routePaper} stroke={routeInk} strokeWidth="3" />
                <text
                  y="32"
                  textAnchor="middle"
                  fontSize="23"
                  fontStyle="italic"
                  fontWeight="bold"
                  fill={labelInk}
                  stroke={routePaper}
                  strokeWidth="5"
                  strokeLinejoin="round"
                  paintOrder="stroke fill"
                >
                  {stop.name}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>
      <div className="passage vitrine" hidden>
        <div />
      </div>
      <div className="passage lock" hidden>
        <svg viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid slice">
          <defs>
            <clipPath id="opening">
              <path
                clipRule="evenodd"
                d="M0 0H1672V941H0Z M866 421 A67 67 0 1 0 806 421 L776 615 H896 Z"
              />
            </clipPath>
          </defs>
          <image
            width="1672"
            height="941"
            href="/art/lock.webp"
            clipPath="url(#opening)"
          />
        </svg>
      </div>
      <div className="passage fold" hidden>
        <Volume digital />
      </div>
      <div className="passage dawn" hidden>
        {Array.from({ length: 28 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 47) % 101) + "%",
              top: ((i * 37) % 100) + "%",
              transform:
                "translate3d(calc(var(--f) * " +
                (i % 2 ? 1 : -1) * (i % 13) +
                "vw), calc(var(--f) * -" +
                (i % 33) +
                "vh),0)",
            }}
          />
        ))}
      </div>
    </div>
  );
}
