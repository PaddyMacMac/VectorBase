import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { routeIndex, routeHref } from "./routes";

import { updateMetadata } from "./metadata";
const phone = "(max-width: 720px)";
// Fragment navigation works with the same static entry point in every environment.
export function useRoutes(paused: boolean) {
  const [view, show] = useState(routeIndex);
  const [isPhone, setPhone] = useState(() => matchMedia(phone).matches);
  const [menu, setMenu] = useState(false);
  const scroll = useRef(new Map<number, number>());
  const current = useRef(view);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  function route() {
    const next = routeIndex();
    if (matchMedia(phone).matches && current.current !== next)
      scroll.current.set(current.current, window.scrollY);
    current.current = next;
    setMenu(false);
    show(next);
  }
  useEffect(() => {
    const narrow = matchMedia(phone);
    const restoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    function resize() {
      setPhone(narrow.matches);
      setMenu(false);
      scroll.current.clear();
    }
    function close(e: KeyboardEvent) {
      if (e.key === "Escape") setMenu(false);
    }
    window.addEventListener("hashchange", route);
    window.addEventListener("keydown", close);
    narrow.addEventListener("change", resize);
    return () => {
      history.scrollRestoration = restoration;
      window.removeEventListener("hashchange", route);
      window.removeEventListener("keydown", close);
      narrow.removeEventListener("change", resize);
    };
  }, []);

  useLayoutEffect(() => {
    updateMetadata(view);
    if (first.current) {
      first.current = false;
      return;
    }
    const mobile = matchMedia(phone).matches;
    const position = mobile ? (scroll.current.get(view) ?? 0) : 0;
    window.scrollTo({ top: position, behavior: "instant" });
    if (!mobile) return;
    main.current?.focus({ preventScroll: true });
    if (
      main.current?.closest(".paused") ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const transition = main.current?.animate?.(
      [
        { opacity: 0.52, transform: "translateY(8px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 210, easing: "cubic-bezier(.16,.8,.3,1)" },
    );
    return () => transition?.cancel();
  }, [view]);

  // New navigation starts at the top. Back and Forward restore the mobile position.
  function go(next: number) {
    setMenu(false);
    scroll.current.delete(next);
    if (next === current.current) {
      window.scrollTo({ top: 0, behavior: paused ? "instant" : "smooth" });
      return;
    }
    location.hash = routeHref(next);
  }
  return { view, menu, setMenu, go, main, isPhone };
}
