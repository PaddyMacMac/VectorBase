import { useEffect, useRef } from "react";
import { Pause, Play } from "lucide-react";
import { createScene } from "./Synapse";
import { sceneBounds } from "./neural";

type Scene = {
  image: string;
  paused: boolean;
  toggle: () => void;
};

export function Prism({ image, paused, toggle }: Scene) {
  const ref = useRef<HTMLCanvasElement>(null);
  const time = useRef(0);
  const pointer = useRef({ x: 0, y: 0, turn: 0, tilt: 0, burst: -10 });
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const element: HTMLCanvasElement = canvas;
    const context = element.getContext("2d");
    const frame = element.closest<HTMLElement>(".hero-frame");
    if (!context || !frame) return;
    const paint = createScene(),
      c = context,
      p = pointer.current;
    let active = true,
      id = 0,
      previous = 0,
      width = 0,
      height = 0,
      scale = 1;
    let bounds = sceneBounds(0, 0, false);
    function resize() {
      const { clientWidth: w, clientHeight: h } = element;
      width = w;
      height = h;
      scale = Math.min(
        devicePixelRatio || 1,
        2,
        Math.sqrt(1700000 / Math.max(1, w * h)),
      );
      element.width = Math.round(w * scale);
      element.height = Math.round(h * scale);
      bounds = sceneBounds(w, h, matchMedia("(max-width:720px)").matches);
      restart();
    }
    function update(stamp: number) {
      if (!width || !height) return;
      const delta = previous ? Math.min(0.06, (stamp - previous) / 1000) : 0;
      previous = stamp;
      if (!paused) {
        time.current += delta;
        const ease = 1 - Math.exp(-delta * 5.6);
        p.turn += (p.x - p.turn) * ease;
        p.tilt += (p.y - p.tilt) * ease;
      }
      const ping = Math.max(0, 1 - (time.current - p.burst) / 1.24);
      const { x, y, radius } = bounds;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, element.width, element.height);
      c.setTransform(element.width / width, 0, 0, element.height / height, 0, 0);
      c.translate(x + p.turn * radius * 0.085, y + p.tilt * radius * 0.07);
      paint(c, time.current, radius, p.turn, p.tilt, ping);
    }
    function animate(stamp: number) {
      if (stamp - previous >= 1000 / 40 - 1) update(stamp);
      id = requestAnimationFrame(animate);
    }
    function restart() {
      cancelAnimationFrame(id);
      previous = 0;
      if (!active || document.hidden) return;
      update(performance.now());
      if (!paused) id = requestAnimationFrame(animate);
    }
    function aim(e: PointerEvent) {
      if (paused) return;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      p.x = Math.max(
        -1,
        Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2),
      );
      p.y = Math.max(
        -0.8,
        Math.min(0.8, ((e.clientY - rect.top) / rect.height - 0.5) * 1.6),
      );
    }
    function reset() {
      p.x = 0;
      p.y = 0;
    }
    function pulse(e: PointerEvent) {
      if (paused || (e.target instanceof Element && e.target.closest("button,input,select,a")))
        return;
      p.burst = time.current;
      aim(e);
    }
    const resizeWatch = new ResizeObserver(resize);
    const visibility = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      restart();
    });
    resizeWatch.observe(element);
    visibility.observe(element);
    document.addEventListener("visibilitychange", restart);
    frame.addEventListener("pointermove", aim, { passive: true });
    frame.addEventListener("pointerleave", reset);
    frame.addEventListener("pointerdown", pulse, { passive: true });
    frame.addEventListener("pointercancel", reset);
    return () => {
      cancelAnimationFrame(id);
      resizeWatch.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", restart);
      frame.removeEventListener("pointermove", aim);
      frame.removeEventListener("pointerleave", reset);
      frame.removeEventListener("pointerdown", pulse);
      frame.removeEventListener("pointercancel", reset);
    };
  }, [paused]);
  return (
    <>
      <div
        className="prism"
        aria-hidden="true"
        style={{
          backgroundImage:
            "linear-gradient(#06061cc9,#0b0722ca),url(" + image + ")",
        }}
      >
        <canvas ref={ref} />
      </div>
      <button
        type="button"
        className="toggle-motion"
        onClick={toggle}
        aria-label={paused ? "Play animation" : "Pause animation"}
        title={paused ? "Play animation" : "Pause animation"}
      >
        {paused ? <Play /> : <Pause />}
      </button>
    </>
  );
}
