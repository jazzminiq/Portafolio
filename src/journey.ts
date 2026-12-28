import {
  unit as clamp,
  modelAt,
  ramp,
  passage,
  envelope,
  travel,
  type Frame,
} from "./motion";
import { useEffect, useRef, useState, type RefObject } from "react";

// Screen lengths, measured from the start of the cover to each reading position.
export const coverLength = 2.7;
const interval = 1.66;
const zoom = [0.19, 0.2, 0.34, 0.17, 0.22, 0.14, 0];
export const stop = (n: number) =>
  n === 0 ? 0 : coverLength + (n - 1) * interval;
export function useJourney(
  page: RefObject<HTMLElement | null>,
  reduced: boolean,
  count: number,
  wind: RefObject<GainNode | null>,
) {
  const progress = useRef<Frame>({ cover: 0, position: 0 });
  const [chapter, setChapter] = useState(0);
  const [rest, setRest] = useState(false);
  const target = useRef(0);
  const seek = useRef((_: number) => {});
  const total = stop(count);
  useEffect(() => {
    const root = page.current!;
    const front = root.querySelector<HTMLElement>(".front")!;
    const folio = root.querySelector<HTMLElement>(".folio")!;
    const print = root.querySelector<HTMLElement>(".print")!;
    const spreads = Array.from(root.querySelectorAll<HTMLElement>(".spread"));
    const transitions = Array.from(
      root.querySelectorAll<HTMLElement>(".passage"),
    );
    let length = 1,
      frame = 0,
      previous = 0,
      position = 0,
      velocity = 0,
      active = -1,
      idle: boolean | undefined;
    let navigation: {
      from: number;
      to: number;
      time: number;
      duration: number;
    } | null = null;
    const measure = () => {
      length = Math.max(1, root.offsetHeight - innerHeight);
    };
    const copies = spreads.map((layer) =>
      layer.querySelector<HTMLElement>(".copy")!,
    );
    const scenes = spreads.map((layer) =>
      layer.querySelector<HTMLElement>(".plate")!,
    );
    const read = () => total * clamp(scrollY / length);
    function draw(x: number) {
      const p = clamp(x / coverLength);

      const pos = 1 + (x - coverLength) / interval;
      const lastModel = modelAt(progress.current.position);
      const model = modelAt(pos);
      progress.current.cover = p;
      progress.current.position = pos;
      // A "next" click half-way through a passage should finish this passage.
      const current =
        p < 0.94 ? 0 : Math.min(count, Math.max(1, Math.floor(pos + 0.22)));
      if (current !== active) {
        setChapter(current);
        active = current;
      }
      const outsideStreet = p >= 0.96;
      if (idle !== outsideStreet) {
        idle = outsideStreet;
        setRest(idle);
      }
      front.style.opacity = String(1 - ramp(0.045, 0.325, p));
      front.style.transform =
        "translate3d(0," + -Math.min(0.32, p) * 38 + "vh,0)";
      print.style.transform = "scale(" + (1 + p * 0.35) + ")";
      folio.style.setProperty("--read", String(clamp((pos - 1) / (count - 1))));
      // The reflection and the edge of the incoming city move together.
      const glass = 1 - travel(clamp((pos - 3.295) / 0.43));
      for (let i = 0; i < count; i++) {
        const layer = spreads[i],
          local = pos - (i + 1);
        const visible = (i === 0 ? p > 0.74 : local > -0.72) && local < 0.75;
        if (layer.hidden === visible) layer.hidden = !visible;
        if (!visible) continue;
        const arriving =
          i === 0
            ? ramp(0.745, 0.95, p)
            : i === 4
              ? ramp(-0.63, -0.44, local)
              : ramp(-0.6, -0.385, local);
        const exit = ramp(0.08, 0.68, local);
        if (i === 0) {
          layer.style.opacity = "1";
          layer.style.setProperty("--arrive", String(arriving));
        } else if (i === 3) {
          layer.style.opacity = "1";
          layer.style.setProperty("--pane", String(glass));
        } else {
          layer.style.opacity = String(arriving);
        }
        const copy = copies[i];
        const text =
          (i === 0
            ? ramp(0.85, 0.985, p)
            : ramp(i === 1 || i === 5 ? -0.216 : -0.255, -0.085, local)) *
          (1 - ramp(0.085, 0.196, local));
        copy.style.opacity = String(text);
        if (layer.classList.contains("santa")) {
          layer.style.setProperty("--album-opacity", String(text));
        }
        copy.style.visibility = text < 0.05 ? "hidden" : "visible";
        copy.style.transform =
          "translate3d(0," + (1 - text) * (local > 0 ? -14 : 14) + "px,0)";
        const scene = scenes[i];
        const reveal = ramp(i === 1 ? -0.26 : -0.435, -0.035, local);
        if (i !== 0 && i !== 4) {
          const n = i === 1 ? Math.floor(reveal * 13) / 13 : reveal;
          scene.style.setProperty("--reveal", String(n));
        }
        if (i === 2) scene.style.setProperty("--depart", String(exit));
        // Register the full-frame print with WebGL before the text enters.
        const intro = 1 - ramp(-0.59, -0.035, local);
        const framed = i === 1 || i === 4 || i === 5;
        const scale = 1 + (framed ? 0 : intro * 0.08) + exit * zoom[i];
        scene.style.transform = "scale(" + scale + ")";
        if (framed) {
          layer.style.setProperty(
            "--land",
            String(ramp(i === 4 ? -0.26 : -0.22, -0.08, local)),
          );
        }
      }
      transitions.forEach((tr, i) => {
        const f = passage(pos - i - 1);
        const hide =
          f <= 0 ||
          f >= 1 ||
          reduced ||
          Boolean(model && progress.current.invalidate);
        if (tr.hidden !== hide) tr.hidden = hide;
        if (tr.hidden) return;
        if (i === 2) tr.style.setProperty("--pane", String(glass));
        if (i === 3) {
          tr.style.setProperty("--iris", String(ramp(0.018, 0.235, f)));
          const through = ramp(0.12, 0.85, f);
          tr.style.setProperty("--approach", String(through));
          tr.style.setProperty("--through", String(19 ** through));
        }
        tr.style.setProperty("--f", String(f));
        tr.style.setProperty("--a", String(ramp(0, 0.4, f)));
        tr.style.setProperty("--b", String(ramp(0.48, 1, f)));
        tr.style.opacity = String(
          i === 3 ? 1 - ramp(0.75, 0.99, f) : envelope(f),
        );
      });
      if (model || lastModel || p < 0.96) progress.current.invalidate?.();
      if (wind.current?.context.state === "running") {
        const g = wind.current;
        g.gain.setTargetAtTime(
          0.026 +
            0.035 * Math.sin(Math.PI * p) +
            0.014 * Math.sin(pos * Math.PI) ** 2,
          g.context.currentTime,
          0.12,
        );
      }
    }
    const tick = (now: number) => {
      frame = 0;
      const dt = previous ? Math.min(0.06, (now - previous) / 1000) : 1 / 60;
      previous = now;
      if (navigation) {
        velocity = 0;
        const { time, from, to, duration } = navigation;
        const t = clamp((now - time) / duration);
        position = target.current = from + (to - from) * travel(t);
        window.scrollTo({
          top: (position * length) / total,
          behavior: "instant",
        });
        if (t === 1) navigation = null;
      } else {
        // Closed-form critically damped spring. Preserve velocity between wheel ticks.
        const error = position - target.current;
        const frequency = 15 + 4 * clamp(Math.abs(error) - 0.65);
        const decay = Math.exp(-frequency * dt);
        const k = velocity + frequency * error;
        position = target.current + (error + k * dt) * decay;
        velocity = (velocity - frequency * k * dt) * decay;
        if (
          position <= 0 ||
          position >= total ||
          (Math.abs(velocity) < 0.009 && Math.abs(error) < 0.0009)
        ) {
          position = Math.max(0, Math.min(total, position));
          if (Math.abs(error) < 0.0009) position = target.current;
          velocity = 0;
        }
      }
      draw(position);
      if (
        navigation ||
        Math.abs(velocity) > 0.009 ||
        Math.abs(target.current - position) > 0.00001
      )
        frame = requestAnimationFrame(tick);
      else previous = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const scroll = () => {
      if (navigation) {
        // Ignore our own rounded scrollTo events. A scrollbar drag or an
        // accessibility scroll command can interrupt just like a wheel tick.
        if (Math.abs(scrollY - (position * length) / total) <= 1.5) return;
        navigation = null;
      }
      const x = read();
      if (reduced) {
        const nearest =
          x < coverLength * 0.5
            ? 0
            : Math.max(1, Math.round((x - coverLength) / interval) + 1);
        position = target.current = stop(nearest);
        draw(position);
      } else {
        target.current = x;
        wake();
      }
    };
    const cancel = () => {
      if (navigation) {
        navigation = null;
        scroll();
      }
    };
    const resize = () => {
      measure();
      scroll();
    };
    seek.current = (n) => {
      const to = stop(n);
      velocity = 0;
      const distance = Math.abs(position - to);
      if (reduced || distance > 3.05 || distance < 0.008) {
        navigation = null;
        position = target.current = to;
        window.scrollTo({ top: (to * length) / total, behavior: "instant" });
        draw(to);
      } else {
        const street = Math.min(position, to) < coverLength - 0.05;
        const portal =
          Math.min(position, to) >= stop(4) - 0.03 &&
          Math.max(position, to) <= stop(5) + 0.03;
        const fullTime = street ? 2950 : portal ? 2950 : 2200;
        navigation = {
          from: position,
          to,
          time: performance.now(),
          duration:
            fullTime *
            Math.min(
              1,
              Math.sqrt(distance / (street ? coverLength : interval)),
            ),
        };
        wake();
      }
    };
    measure();
    position = target.current = read();
    if (reduced) scroll();
    else draw(position);
    addEventListener("resize", resize);
    addEventListener("scroll", scroll, { passive: true });
    addEventListener("wheel", cancel, { passive: true });
    addEventListener("touchstart", cancel, { passive: true });
    addEventListener("keydown", cancel);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", resize);
      removeEventListener("scroll", scroll);
      removeEventListener("wheel", cancel);
      removeEventListener("touchstart", cancel);
      removeEventListener("keydown", cancel);
    };
  }, [page, reduced, count, total, wind]);
  return { chapter, rest, progress, seek, height: (1 + total) * 100 + "svh" };
}
