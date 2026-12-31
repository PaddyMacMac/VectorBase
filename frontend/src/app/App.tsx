import { errorMessage } from "../shared/lib/errors";
import { Activity, lazy, Suspense, useEffect, useMemo, useState } from "react";

import { TopBar, SiteFooter } from "../navigation/Navigation";
import { PageHero } from "../shared/ui/PageHero";
import {
  api,
  demo,
  publicSite,
  money,
  type Product,
  type Hit,
} from "../api/api";
import { icon } from "../shared/ui/symbols";
import { ProductName } from "../features/catalogue/ProductName";
import { ProductEditor, type Action } from "../features/catalogue/ProductEditor";
import { Results } from "../features/search/Results";
import { Home } from "../features/home/Home";

import { tabs } from "../navigation/routes";
import { useCatalogue } from "../features/catalogue/useCatalogue";
import { filterProducts } from "../features/catalogue/catalogue";
import { useRoutes } from "../navigation/useRoutes";

const Lab = lazy(() => import("../features/lab/Lab").then((module) => ({ default: module.Lab })));
const Chat = lazy(() => import("../features/assistant/Chat").then((module) => ({ default: module.Chat })));
const Guide = lazy(() => import("../features/guide/Guide").then((module) => ({ default: module.Guide })));
const Settings = lazy(() => import("../features/settings/Settings").then((module) => ({ default: module.Settings })));

export function App() {
  const { rows, status, setStatus, loading, offline, setOffline, pending, load } = useCatalogue();
  const [action, edit] = useState<Action>();
  const [catalogueVersion, updateVersion] = useState(0);
  const [paused, pause] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const { view, menu, setMenu, go, main, isPhone } = useRoutes(paused);
  const [visited, setVisited] = useState(() => new Set([view]));
  useEffect(() => {
    setVisited((previous) => previous.has(view) ? previous : new Set([...previous, view]));
  }, [view]);
  const [q, setQ] = useState(""),
    [filter, setFilter] = useState(""),
    [sort, setSort] = useState("Product ID"),
    [page, setPage] = useState(0);
  const [searched, setSearched] = useState("");
  const [results, setResults] = useState<Hit[]>(),
    [heading, setHeading] = useState(""),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [price, setPrice] = useState("");
  const matched = useMemo(() => filterProducts(rows, filter, sort), [rows, filter, sort]);
  const size = 6,
    last = Math.max(0, Math.ceil(matched.length / size) - 1),
    current = Math.min(page, last);
  function reset() {
    setHeading("");
    setResults(undefined);
    setErr("");
  }
  async function run(text: string, product?: Product, ignorePrice = false) {
    if (!text.trim() || busy) return;
    setErr("");
    setBusy(true);
    setResults(undefined);
    setSearched(text);
    setHeading(
      product
        ? "Similar to " + product.name
        : "Matches for “" + text.trim() + "”",
    );
    try {
      if (!product && !status.enabled) {
        setFilter(text);
        setPage(0);
        reset();
        return;
      }
      setResults(
        product
          ? await api.similar(product.id)
          : await api.search(
              text.trim(),
              ignorePrice || price === "" ? undefined : Number(price),
            ),
      );
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={paused ? "app paused" : "app"}>
      <TopBar
        view={view}
        menu={menu}
        setMenu={setMenu}
        go={go}
      />
      <main ref={main} tabIndex={-1} aria-label={tabs[view]} data-view={view}>
        <Activity mode={view === 4 ? "visible" : "hidden"}>
          <Home
            active={view === 4}
            go={go}
            enabled={status.enabled}
            paused={paused}
            toggle={() => pause((value) => !value)}
            search={(text) => {
              setQ(text);
              setFilter("");
              setPage(0);
              setPrice("");
              go(0);
              void run(text, undefined, true);
            }}
          />
        </Activity>
        {view !== 4 && (
          <>
            <PageHero
              view={view}
              paused={paused}
              toggle={() => pause((value) => !value)}
              enabled={status.enabled}
              loading={loading}
              busy={busy}
              offline={offline}
              isPhone={isPhone}
              q={q}
              setQ={setQ}
              search={run}
            />
            <div className="wrap body">
              {offline && view !== 5 && (
                <div className="notice">
                  Cannot reach the backend on port 8080.{" "}
                  <button onClick={load}>Retry</button>
                </div>
              )}
              {!offline && !loading && !status.enabled && view < 2 && (
                <div className="notice">
                  Gemini is off.{" "}
                  <button onClick={() => go(5)}>Open AI Settings</button> for
                  key setup and connection tests.
                </div>
              )}
              {status.paused && view !== 5 && (
                <div className="notice">
                  Indexing paused. Check your Gemini key, model access,
                  connection and quota.{" "}
                  <button
                    onClick={() =>
                      api
                        .retry()
                        .then(setStatus)
                        .catch(() => setOffline(true))
                    }
                  >
                    Retry indexing
                  </button>
                </div>
              )}
              {pending > 0 && status.enabled && !status.paused && view < 2 && (
                <div className="notice">
                  Indexing {pending} products. Search and chat use only ready
                  products.
                </div>
              )}
              {view === 0 && (
                <>
                  {heading && (
                    <section className="surface inset matches">
                      <div className="split">
                        <h2>{heading}</h2>
                        <button
                          className="btn secondary"
                          disabled={busy}
                          onClick={() => {
                            reset();
                            setPrice("");
                          }}
                        >
                          Close {icon("x-lg")}
                        </button>
                      </div>
                      {busy && <p className="thinking">Finding matches…</p>}
                      {err && <p role="alert">{err}</p>}
                      {results && <Results hits={results} sample={demo} />}
                      {!heading.startsWith("Similar to") && (
                        <form
                          className="budget-form"
                          onSubmit={(e) => {
                            e.preventDefault();
                            void run(searched);
                          }}
                        >
                          <label>
                            Max price (£)
                            <input
                              className="form-control"
                              aria-label="Search price limit"
                              type="number"
                              min="0"
                              max="99999999.99"
                              step=".01"
                              value={price}
                              onChange={(e) => setPrice(e.target.value)}
                              placeholder="Any"
                            />
                          </label>
                          <button disabled={busy} className="btn secondary">
                            Apply to search
                          </button>
                        </form>
                      )}
                    </section>
                  )}
                  <section className="surface catalogue">
                    <div className="toolbar">
                      <h2>
                        Product catalogue{" "}
                        <span className="count">{rows.length}</span>
                      </h2>
                      <label className="field">
                        {icon("funnel")}
                        <input
                          type="search"
                          aria-label="Filter products"
                          value={filter}
                          onChange={(e) => {
                            setFilter(e.target.value);
                            setPage(0);
                          }}
                          placeholder={isPhone ? "Filter…" : "Filter products"}
                        />
                      </label>
                      <label className="field">
                        {icon("sort-down")}
                        <select
                          aria-label="Sort products"
                          value={sort}
                          onChange={(e) => {
                            setSort(e.target.value);
                            setPage(0);
                          }}
                        >
                          {[
                            "Product ID",
                            "Newest",
                            "Name",
                            "Price ↑",
                            "Price ↓",
                          ].map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                      </label>
                      <button
                        className="btn secondary"
                        title="Refresh"
                        aria-label="Refresh"
                        onClick={load}
                      >
                        {icon("arrow-clockwise")}
                      </button>
                      {!publicSite && (
                        <button
                          className="btn primary add"
                          disabled={offline || loading}
                          onClick={() => edit({ type: "Add product" })}
                        >
                          {icon("plus-lg")} Add product
                        </button>
                      )}
                    </div>
                    <table>
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Price</th>
                          <th>
                            Embedding{" "}
                            <button
                              className="info"
                              aria-label="About embeddings"
                              onClick={() => go(3)}
                            >
                              {icon("info-circle")}
                            </button>
                          </th>
                          <th>3D vector</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {matched
                          .slice(current * size, current * size + size)
                          .map((p) => (
                            <tr key={p.id}>
                              <td>
                                <button
                                  className="name"
                                  aria-label={"Edit description for " + p.name}
                                  title="View or edit description"
                                  onClick={() =>
                                    edit({ type: "Edit description", p })
                                  }
                                >
                                  <ProductName p={p} />
                                </button>
                              </td>
                              <td className="price">{money(p.price)}</td>
                              <td>
                                <span
                                  className={
                                    "indexed " + (p.indexed ? "ready" : "")
                                  }
                                >
                                  {icon(
                                    p.indexed ? "check-circle-fill" : "circle",
                                  )}
                                  {demo
                                    ? "Sample"
                                    : p.indexed
                                      ? "Indexed"
                                      : status.enabled
                                        ? "Pending"
                                        : "Manual"}
                                </span>
                              </td>
                              <td className="vectors">
                                {p.embedding ? (
                                  p.embedding.map((v, i) => (
                                    <span title={"XYZ"[i] + " = " + v} key={i}>
                                      {Math.abs(v) >= 1000
                                        ? v.toExponential(1)
                                        : v.toFixed(2)}
                                    </span>
                                  ))
                                ) : (
                                  <small>—</small>
                                )}
                              </td>
                              <td>
                                <div className="actions">
                                  <button
                                    className="similar"
                                    disabled={
                                      busy || (!p.indexed && !p.embedding)
                                    }
                                    onClick={() => {
                                      void run(p.name, p);
                                      window.scrollTo(0, 0);
                                    }}
                                  >
                                    {icon("bezier2")} Find similar
                                  </button>
                                  {!publicSite && (
                                    <button
                                      title="Edit price"
                                      aria-label={"Edit price for " + p.name}
                                      onClick={() =>
                                        edit({ type: "Edit price", p })
                                      }
                                    >
                                      {icon("pencil")}
                                    </button>
                                  )}
                                  {!publicSite && (
                                    <button
                                      title="Delete product"
                                      aria-label={"Delete " + p.name}
                                      onClick={() =>
                                        edit({ type: "Delete product", p })
                                      }
                                    >
                                      {icon("trash3")}
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                    {!matched.length && (
                      <p className="p-4 text-center">
                        {loading ? "Loading…" : "No products found."}
                      </p>
                    )}
                    <footer>
                      <span>
                        {matched.length ? current * size + 1 : 0}–
                        {Math.min(matched.length, (current + 1) * size)} of{" "}
                        {matched.length} products
                      </span>
                      <div>
                        <button
                          aria-label="Previous page"
                          disabled={!current}
                          onClick={() => setPage(current - 1)}
                        >
                          {icon("chevron-left")}
                        </button>{" "}
                        {current + 1} / {last + 1}{" "}
                        <button
                          aria-label="Next page"
                          disabled={current === last}
                          onClick={() => setPage(current + 1)}
                        >
                          {icon("chevron-right")}
                        </button>
                      </div>
                    </footer>
                  </section>
                  {demo ? (
                    <p className="note">
                      Offline preview · Local word matching and sample answers.
                      No Gemini requests. Changes reset on reload.
                    </p>
                  ) : (
                    status.enabled && (
                      <p className="note">
                        {status.embeddingModel} · {status.dimensions} dimensions
                        · pgvector
                      </p>
                    )
                  )}
                </>
              )}

              {view === 5 && (
                <Suspense fallback={<p role="status">Loading settings…</p>}><Settings
                  reload={async () => {
                    reset();
                    await load();
                  }}
                /></Suspense>
              )}
            </div>
          </>
        )}
        <Activity mode={view === 2 ? "visible" : "hidden"}>
          <div className="wrap body">
            {(view === 2 || visited.has(2)) && <Suspense fallback={<p role="status">Loading vector lab…</p>}><Lab key={catalogueVersion} /></Suspense>}
          </div>
        </Activity>
        <Activity mode={view === 3 ? "visible" : "hidden"}>
          <div className="wrap body">
            {(view === 3 || visited.has(3)) && <Suspense fallback={<p role="status">Loading guide…</p>}><Guide open={() => go(2)} /></Suspense>}
          </div>
        </Activity>
        <div className="wrap chat-wrap" hidden={view !== 1}>
          {(view === 1 || visited.has(1)) && <Suspense fallback={<p role="status">Loading assistant…</p>}><Chat status={status} /></Suspense>}
        </div>
      </main>
      <SiteFooter />

      {action && (
        <ProductEditor
          ai={status.enabled}
          action={action}
          close={(changed) => {
            if (changed) {
              updateVersion((n) => n + 1);
              reset();
              if (action.type === "Add product") {
                setSort("Newest");
                setFilter("");
                setPage(0);
              }
              void load();
            }
            edit(undefined);
          }}
        />
      )}
    </div>
  );
}
