import { createRoot } from "react-dom/client";
import { lazy, Suspense, useEffect, useState, useRef } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowRight,
  Download,
  VolumeX,
  Volume2,
  X,
} from "lucide-react";
import "@fontsource/bodoni-moda/latin-400.css";
import "@fontsource/eb-garamond/latin-400-italic.css";
import "@fontsource/eb-garamond/latin-400.css";
import "@fontsource/manrope/latin-600.css";
import { language } from "./data";
import "./style.css";
import "./plates.css";
import { chapters, education, experience, type Sheet, type Lang } from "./chapters";
import { useJourney, coverLength } from "./journey";
import { Spread, Passages, Closing } from "./Plates";
const Scene = lazy(() => import("./Scene"));
const webGL = (() => {
  const context = document.createElement("canvas").getContext("webgl2");
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(context);
})();
const motion = matchMedia("(prefers-reduced-motion: reduce)");

const cv = "/Jazmin-Valente-CV.pdf";

function Monogram() {
  return (
    <svg className="logo" viewBox="0 0 210 110" fill="none" aria-hidden="true">
      <path
        fill="currentColor"
        d="M111 7C57 4 23 48 48 55C60 59 76 35 81 22C64 51 45 67 47 45Q51 17 107 9C78 24 69 97 25 101C-1 103 2 72 35 66C51 63 78 64 98 77C74 60 41 58 20 68C-4 79 -5 110 28 104C87 94 83 22 111 7Z"
      />
      <path
        fill="currentColor"
        d="M90 42Q108 35 119 36L110 40L90 94Q142 20 170 37Q176 42 165 47Q179 32 155 38Q132 42 82 106L78 108L99 41Z"
      />
      <path
        stroke="#981919"
        strokeWidth="1.5"
        d="M47 64C84 62 90 98 127 83S215 45 201 77"
      />
    </svg>
  );
}

function App() {
  const [lang, setLang] = useState<Lang>(() =>
    location.pathname.startsWith("/en")
      ? "en"
      : location.pathname.startsWith("/es")
        ? "es"
        : localStorage.getItem("lang") === "en"
          ? "en"
          : "es",
  );
  const l = language[lang],
    [sheet, setSheet] = useState<Sheet>("index");
  const [loaded, setLoaded] = useState(false),
    [reduced, setReduced] = useState(motion.matches);
  const items = chapters(lang);
  const [selected, select] = useState(0);
  const [sound, setSound] = useState(false);
  const book = useRef<HTMLDialogElement>(null),
    page = useRef<HTMLElement>(null);
  const audio = useRef<AudioContext | null>(null),
    wind = useRef<GainNode | null>(null);
  const { chapter, rest, progress, seek, height } = useJourney(
    page,
    reduced,
    items.length,
    wind,
  );
  // Decode etchings one at a time before the first scroll into a hidden chapter.
  // Browsers otherwise defer this work until the plate is made visible.
  useEffect(() => {
    if (webGL && !loaded && !reduced) return;
    let cancelled = false;
    const plates = Array.from(
      page.current!.querySelectorAll<HTMLImageElement>(".engraving img"),
    );
    const keyhole = new Image();
    keyhole.src = "/art/lock.webp";
    const atlas = new Image();
    atlas.src = "/art/atlas.webp";
    plates.splice(2, 0, atlas);
    plates.splice(5, 0, keyhole);
    async function prepare() {
      for (const image of plates) {
        if (cancelled) break;
        await image.decode().catch(() => undefined);
        await new Promise((resolve) => setTimeout(resolve, 45));
      }
    }
    void prepare();
    return () => {
      cancelled = true;
    };
  }, [loaded, reduced]);
  const end = chapter === items.length;
  const educationTitle = lang === "es" ? "Formación académica" : "Education";
  function switchLang(code: Lang) {
    history.replaceState(null, "", "/" + code);
    localStorage.setItem("lang", code);
    setLang(code);
  }
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = "Jazmín Valente · " + l.title;
  }, [lang]);
  useEffect(() => {
    const preference = () => setReduced(motion.matches);
    motion.addEventListener("change", preference);
    return () => motion.removeEventListener("change", preference);
  }, []);
  function restart() {
    const curtain = page.current!.querySelector<HTMLElement>(".closing")!;
    if (reduced) {
      go(0);
      return;
    }
    curtain.hidden = false;
    curtain.animate(
      [
        { opacity: 0 },
        { opacity: 1, offset: 0.24 },
        { opacity: 1, offset: 0.73 },
        { opacity: 0 },
      ],
      { duration: 1580 },
    ).onfinish = () => {
      curtain.hidden = true;
    };
    setTimeout(() => go(0), 620);
  }
  function go(n: number) {
    book.current?.close();
    seek.current(n);
  }
  function open(s: Sheet, project = 0) {
    select(project);
    setSheet(s);
    if (!book.current?.open) book.current?.showModal();
    book.current!.scrollTop = 0;
  }
  useEffect(() => {
    if (sheet === "work" && selected !== -1 && book.current?.open)
      book.current.querySelector("details[open]")?.scrollIntoView({
        block: "nearest",
        behavior: reduced ? "instant" : "smooth",
      });
  }, [sheet, selected, reduced]);
  function toggle() {
    if (!audio.current) {
      const ctx = new AudioContext();
      audio.current = ctx;
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 580;
      const gain = ctx.createGain();
      gain.gain.value = 0.034;
      wind.current = gain;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
    }
    setSound(!sound);
  }
  useEffect(() => {
    const manage = () => {
      if (!sound || document.hidden) void audio.current?.suspend();
      else void audio.current?.resume();
    };
    manage();
    document.addEventListener("visibilitychange", manage);
    return () => document.removeEventListener("visibilitychange", manage);
  }, [sound]);
  const download = (
    <a href={cv} download>
      <Download />
      {l.cv}
    </a>
  );
  return (
    <main ref={page} data-cover-length={coverLength} style={{ height }}>
      <div className="stage">
        <div className="background" aria-hidden>
          <div className="print">
            <img src="/art/bob.webp" alt="" />
            <svg viewBox="0 0 840 150">
              <path
                fill="#961024"
                d="M840 43 Q715 150 545 61 T244 82 Q151 33 0 111 Q141 38 238 81 C404 160 433 -7 584 44 Q739 99 840 30Z"
              />
            </svg>
          </div>
        </div>
        {webGL && !reduced && (
          <div className={"world " + (loaded ? "loaded" : "")} aria-hidden>
            <Suspense fallback={null}>
              <Scene
                paused={rest}
                progress={progress}
                ready={() => setLoaded(true)}
              />
            </Suspense>
          </div>
        )}
        {items.map((item, i) => (
          <Spread
            key={item.art}
            item={item}
            lang={lang}
            active={chapter === i + 1}
            show={() => open(item.sheet, item.project)}
          />
        ))}
        <Passages />
        <Closing />
        <div className="edges" />
        <div className="front">
          <h1>
            Jazmín
            <br />
            Valente
          </h1>
          <p className="subtitle">{l.title}</p>
          <div className="fleur" aria-hidden>
            ⚜
          </div>
          <p className="role">
            Employee Experience ・ Strategic Design
            <br />
            Culture ・ Change &amp; AI
          </p>
        </div>
        <header>
          <button aria-label={l.home} onClick={() => go(0)}>
            <Monogram />
          </button>
          <nav>
            <button
              aria-pressed={lang === "es"}
              onClick={() => switchLang("es")}
            >
              ES
            </button>{" "}
            /{" "}
            <button
              aria-pressed={lang === "en"}
              onClick={() => switchLang("en")}
            >
              EN
            </button>
            <button className="menu" onClick={() => open("index")}>
              {l.index}
              <span />
            </button>
          </nav>
        </header>
        <div className="folio" hidden={!chapter} aria-hidden>
          {String(chapter).padStart(2, "0")} /{" "}
          {String(items.length).padStart(2, "0")}
        </div>
        <footer>
          {download}
          <button onClick={() => (end ? restart() : go(chapter + 1))}>
            {end ? <ArrowUp /> : <ArrowDown />}
            {end ? l.home : chapter ? l.next[chapter - 1] : l.discover}
          </button>
          <button aria-pressed={sound} onClick={toggle}>
            {sound ? <Volume2 /> : <VolumeX />}
            {l.sound}
          </button>
        </footer>
        <div className="corners" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
      <dialog
        ref={book}
        aria-labelledby="section-title"
        onClick={(e) => {
          if (e.target === book.current) book.current.close();
        }}
      >
        <article>
          <div className="tools">
            <button
              onClick={() =>
                sheet === "index" ? book.current?.close() : open("index")
              }
            >
              {sheet === "index" ? l.back : l.index}
            </button>
            <button aria-label={l.close} onClick={() => book.current?.close()}>
              <X />
            </button>
          </div>
          <small>Jazmín Valente</small>
          <h2 id="section-title">
            {sheet === "index"
              ? l.index
              : sheet === "profile"
                ? l.profile
                : sheet === "work"
                  ? l.work
                  : sheet === "career"
                    ? educationTitle
                    : sheet === "experience"
                      ? (lang === "es" ? "Experiencia profesional" : "Professional experience")
                      : l.contact}
          </h2>
          {sheet === "index" && (
            <div className="options">
              <button onClick={() => go(0)}>{l.cover}</button>
              {items.map((item, i) => (
                <button
                  key={item.art}
                  aria-current={chapter === i + 1 ? "step" : undefined}
                  onClick={() => go(i + 1)}
                >
                  {i === 0 ? l.chapter : item.heading}
                </button>
              ))}
              <small>{lang === "es" ? "Acceso directo" : "Quick links"}</small>
              <button onClick={() => open("profile")}>{l.profile}</button>
              <button onClick={() => open("work")}>{l.work}</button>
              <button onClick={() => open("contact")}>{l.contact}</button>
            </div>
          )}
          {sheet === "profile" && (
            <>
              <p>
                <em>{l.intro}</em>
              </p>
              <p>{l.bio}</p>
              <button onClick={() => open("work")}>
                {l.work} <ArrowRight />
              </button>
            </>
          )}
          {sheet === "career" && (
            <ul className="education">
              {education[lang].map(([program, institution, year]) => (
                <li key={program}>
                  <strong>{program}</strong>
                  <small>{institution} · {year}</small>
                </li>
              ))}
            </ul>
          )}
          {sheet === "experience" &&
            experience[lang].map(({ company, role, highlights }) => (
              <section key={company}>
                <small>{company}</small>
                <p><strong>{role}</strong></p>
                <ul className="experience-highlights">
                  {highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                </ul>
              </section>
            ))}
          {sheet === "work" && (
            <div className="shelf" role="group" aria-label={l.work}>
              {l.cases.map(([name], i) => (
                <button
                  key={name}
                  title={name}
                  aria-label={name}
                  aria-pressed={selected === i}
                  onClick={() => select(i)}
                >
                  <span aria-hidden>
                    {["I", "II", "III", "IV", "V", "VI", "VII"][i]}
                  </span>
                  <i aria-hidden>⚜</i>
                </button>
              ))}
            </div>
          )}
          {sheet === "work" &&
            l.cases.map(([name, org, description], i) => (
              <details key={i} open={i === selected}>
                <summary
                  onClick={(e) => {
                    e.preventDefault();
                    select(selected === i ? -1 : i);
                  }}
                >
                  {name}
                </summary>
                <small>{org}</small>
                <p>{description}</p>
              </details>
            ))}
          {sheet === "contact" && (
            <>
              <p>{l.invitation}</p>
              <p>{l.where}</p>
              <a href="mailto:jazzminiq@gmail.com">
                {l.email} <ArrowRight />
              </a>
              <a
                href="https://www.linkedin.com/in/jazminvalente/"
                target="_blank"
                rel="noreferrer"
              >
                LinkedIn <ArrowRight />
              </a>
            </>
          )}
          <div className="links">
            {download}
            {sheet !== "contact" && (
              <button onClick={() => open("contact")}>{l.contact}</button>
            )}
          </div>
        </article>
      </dialog>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
