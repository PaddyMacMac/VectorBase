import { useState, useEffect } from "react";
import { Settings2, Menu, X, Sun, Moon } from "lucide-react";
import mark from "../assets/brandmark.svg?raw";
import { tabs, primaryTabs, routeHref } from "./routes";
import { demo, publicSite } from "../api/api";
import { PageIcon } from "./PageIcon";

// Embed the mark even when the same SVG is also a Vite HTML entry asset.
const logo = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(mark);

function ThemeSwitch() {
  const [dark, setDark] = useState(
    () => document.documentElement.dataset.theme === "dark",
  );
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {}
  }, [dark]);
  return (
    <button
      className="theme-switch"
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      onClick={() => setDark(!dark)}
    >
      {dark ? <Moon /> : <Sun />}
    </button>
  );
}
try {
  document.documentElement.dataset.theme =
    localStorage.getItem("theme") ?? "light";
} catch {}

type TopProps = {
  view: number;
  menu: boolean;

  setMenu: (m: boolean) => void;
  go: (i: number) => void;
};
export function TopBar({ view, menu, setMenu, go }: TopProps) {
  return (
    <header className="mast">
      <div className="wrap bar">
        <a
          className="brand"
          href="https://clairetech.uk"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="VectorBase by ClaireTech: open ClaireTech.uk"
        >
          <img src={logo} width="42" height="42" alt="VB" />
          <span>
            <strong>
              Vector<b>Base</b>
            </strong>
            <small>by ClaireTech.uk</small>
          </span>
        </a>
        <nav id="pages" className={menu ? "open" : ""} aria-label="Main">
          {primaryTabs.map((i) => {
            return (
              <a
                key={i}
                href={routeHref(i)}
                className={"nav-link" + (view === i ? " active" : "")}
                aria-current={view === i ? "page" : undefined}
                onClick={(event) => {
                  if (
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return;
                  event.preventDefault();
                  setMenu(false);
                  go(i);
                }}
              >
                <PageIcon view={i} />
                {tabs[i]}
              </a>
            );
          })}
          {!publicSite && (
            <button
              type="button"
              className="nav-link nav-settings"
              onClick={() => {
                setMenu(false);
                go(5);
              }}
            >
              <Settings2 />
              AI Settings
            </button>
          )}
        </nav>
        <div className="bar-actions">
          <ThemeSwitch />
          {!publicSite && (
            <button
              className="settings-link"
              title="AI Settings"
              aria-label="AI Settings"
              aria-current={view === 5 ? "page" : undefined}
              onClick={() => go(5)}
            >
              <Settings2 />
              AI Settings
            </button>
          )}
          <button
            className="mobile-link"
            aria-expanded={menu}
            aria-controls="pages"
            aria-label={menu ? "Close menu" : "Open menu"}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap foot">
        <p className="foot-brand">
          <img src={logo} alt="" /> VectorBase <span>by ClaireTech.uk</span>
        </p>
        <p>AI search and assistants that work with your own information.</p>
        <small>
          © {new Date().getFullYear()}{" "}
          <a
            href="https://clairetech.uk"
            target="_blank"
            rel="noopener noreferrer"
          >
            ClaireTech.uk
          </a>
          {demo
            ? " · Offline preview with sample data"
            : " · Spring AI, Gemini and pgvector"}
        </small>
      </div>
    </footer>
  );
}
