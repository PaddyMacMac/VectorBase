import { Prism } from "../../globe/Prism";
import { PageIcon } from "../../navigation/PageIcon";
import { tabs, help } from "../../navigation/routes";
import { icon } from "./symbols";
import splashPage from "../../assets/splash-page.webp";
type Props = {
  view: number;
  paused: boolean;
  toggle: () => void;
  enabled: boolean;
  loading: boolean;
  busy: boolean;
  offline: boolean;
  isPhone: boolean;
  q: string;
  setQ: (value: string) => void;
  search: (text: string) => void;
};
export function PageHero({
  view,
  paused,
  toggle,
  enabled,
  loading,
  busy,
  offline,
  isPhone,
  q,
  setQ,
  search,
}: Props) {
  return (
    <div className={"wrap hero-frame subhero" + (view ? " workspace-hero" : "")}>
      {!view && <Prism
        image={splashPage}

        paused={paused}
        toggle={toggle}
      />}
      <div className="stage">
        <div className="leadtext" key={view}>
          <h1 className="page-title">
            <PageIcon view={view} />
            {tabs[view]}
          </h1>
          <p>
            {!view && !loading && !enabled
              ? "Filter by product name or description. Connect Gemini in AI Settings to search by meaning."
              : help[view]}
          </p>
          {!view && (
            <>
              <form
                className="query"
                onSubmit={(e) => {
                  e.preventDefault();
                  search(q);
                }}
              >
                {icon("search")}
                <input
                  aria-label="Search catalogue"
                  required
                  maxLength={600}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={
                    enabled
                      ? isPhone
                        ? "Try “driving nails”"
                        : "Try “a tool for driving nails”"
                      : "Search products…"
                  }
                />
                <button
                  className="btn primary"
                  disabled={busy || loading || offline}
                >
                  {busy ? "Searching…" : "Search"} {icon("arrow-right")}
                </button>
              </form>
              <div className="prompts">
                <span>Try</span>
                {(enabled
                  ? ["Fresh fruit", "DIY tools", "Smoothie ingredients"]
                  : ["Apple", "Banana", "Hammer"]
                ).map((s) => (
                  <button
                    key={s}
                    disabled={busy || offline}
                    onClick={() => {
                      setQ(s);
                      search(s);
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
