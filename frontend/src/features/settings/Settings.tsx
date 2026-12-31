import { useEffect, useRef, useState } from "react";
import {
  Cable,
  Check,
  CheckCheck,
  Cloud,
  Database as DatabaseIcon,
  KeyRound,
  Layers3,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  X,
} from "lucide-react";
import {
  api,
  demo,
  type Selection,
  type Configuration,
  type Probe,
  type Database,
} from "../../api/api";
import { KeyForm } from "./KeyForm";

type Operation = "test" | "db" | "save" | "refresh" | "retry" | "load";
const nice: Record<string, string> = {
  "gemini-3.5-flash-lite": "Gemini 3.5 Flash-Lite",
  "gemini-3.6-flash": "Gemini 3.6 Flash",
  "gemini-3.1-flash-lite": "Gemini 3.1 Flash-Lite",
  "gemini-embedding-2": "Gemini Embedding 2",
  "gemini-embedding-001": "Gemini Embedding 001",
};

export function Settings({ reload }: { reload: () => Promise<void> }) {
  const [data, setData] = useState<Configuration>(),
    [choice, choose] = useState<Selection>();
  const [probe, setProbe] = useState<Probe>(),
    [database, setDb] = useState<Database>();
  const [busy, setBusy] = useState<Operation>(),
    [error, setError] = useState(""),
    [notice, message] = useState("");
  const [confirm, setConfirm] = useState<"save" | "refresh">();
  const dialog = useRef<HTMLDialogElement>(null);
  const version = useRef(0);
  const pending = data?.counts.pending ?? 0;
  const changed = choice?.embeddingModel !== data?.selected.embeddingModel;
  const dirty = changed || choice?.chatModel !== data?.selected.chatModel;
  const good = probe?.chatOk && probe?.embeddingOk;
  const [keyBusy, setKeyBusy] = useState(false);
  const blocked = !!busy || keyBusy || !data?.enabled;
  const demoPrefix = demo ? "Simulation · " : "";
  const count = data?.counts;
  const pct = count?.total
    ? Math.round((100 * (count.total - count.pending)) / count.total)
    : 0;
  async function run(op: Operation) {
    if (busy) return;
    const id = ++version.current;
    setBusy(op);
    setError("");
    message("");
    if (op === "db" || op === "load") setDb(undefined);
    if (op === "test" || op === "load") setProbe(undefined);
    try {
      if (demo && op !== "load")
        await new Promise((resolve) => setTimeout(resolve, 430));
      if (op === "test" && choice) {
        setProbe(await api.check(choice));
        return;
      }
      if (op === "db") {
        setDb(await api.database());
        return;
      }
      if (op === "retry") await api.retry();
      const result =
        op === "save" && choice
          ? await api.configure(choice, changed)
          : op === "refresh" && choice
            ? await api.regenerate(choice.embeddingModel)
            : await api.settings();
      if (id !== version.current) return;
      setData(result);
      choose(result.selected);
      if (op !== "load") {
        message(
          demoPrefix +
            (op === "save"
              ? "Model choices saved."
              : op === "retry"
                ? "Indexing resumed."
                : "Refresh queued."),
        );
        void reload();
      }
    } catch {
      setError(
        op === "db"
          ? "Could not verify pgvector. Check the Spring Boot API, Docker port 5435 and the vector extension."
          : op === "test"
            ? "Test could not complete. Check the server key, API availability and model access."
            : op === "load"
              ? "Cannot load AI Settings. Start the backend and check PostgreSQL."
              : "The server could not apply the change. Reload settings and check for a running job.",
      );
    } finally {
      setBusy(undefined);
    }
  }
  useEffect(() => {
    void run("load");
  }, []);
  useEffect(() => {
    if (busy || keyBusy || !pending || !data?.enabled || data.paused) return;
    let stopped = false;
    const id = version.current;
    const timer = setTimeout(
      async () => {
        try {
          const next = await api.settings();
          if (stopped || version.current !== id) return;
          setData(next);
          if (!next.counts.pending) {
            message(demoPrefix + "Index up to date.");
            void reload();
          }
        } catch {
          if (!stopped)
            setError("Progress check failed. Reload settings to reconnect.");
        }
      },
      demo ? 450 : 3200,
    );
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [data, busy, keyBusy]);
  useEffect(() => {
    if (confirm) dialog.current?.showModal();
  }, [confirm]);
  function button(op: Operation) {
    return busy === op ? (
      <LoaderCircle className="spinner" />
    ) : op === "test" ? (
      <ShieldCheck />
    ) : op === "db" ? (
      <Cable />
    ) : op === "save" ? (
      <Save />
    ) : (
      <RefreshCw />
    );
  }
  return (
    <section className="settings">
      <div className="settings-notice">
        {demo ? (
          <>
            <Sparkles />
            <span>
              Offline preview. Tests and regeneration are simulated. Choices
              reset on reload.
            </span>
          </>
        ) : (
          <>
            <ShieldCheck />
            <span>
              Key tests request the model list from Google. Model tests use
              Gemini quota.
            </span>
          </>
        )}
        <button
          className="link-btn"
          onClick={() => run("load")}
          disabled={!!busy || keyBusy}
        >
          <RotateCcw /> Reload settings
        </button>
      </div>
      {error && (
        <div className="notice" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="success" role="status">
          <Check /> {notice}
        </div>
      )}
      <div className="settings-grid">
        <article className="surface inset access">
          <div className="split">
            <h2>
              <span className="tile-icon">
                <KeyRound />
              </span>
              Gemini access
            </h2>
            <span className="chip">
              {demo
                ? "Demo"
                : !data
                  ? "Unknown"
                  : data.enabled
                    ? "Key configured"
                    : "Key missing"}
            </span>
          </div>
          {data?.keyMode === "disabled" ? (
            <p>
              Gemini is off for this session. Stop the app and restart without
              -NoAI to configure a key.
            </p>
          ) : data?.keyMode === "environment" ? (
            <p>
              A key was supplied at launch. To manage it here, remove the
              GEMINI_API_KEY override and restart Vectorbase.
            </p>
          ) : (
            <>
              <p>
                {demo
                  ? "Try testing and saving a sample key. No requests leave the preview."
                  : data?.enabled
                    ? "Your key is configured. To replace it, test a new key first."
                    : "Test your key to see how many models Google offers, then save it to load them."}
              </p>
              <KeyForm
                disabled={!!busy || keyBusy || !data}
                working={setKeyBusy}
                saved={() => {
                  void run("load");
                  void reload();
                }}
              />
            </>
          )}
        </article>
        <article className="surface inset models">
          <h2>
            <span className="tile-icon">
              <Sparkles />
            </span>
            Gemini models
          </h2>
          <p>
            {data?.enabled
              ? "Test both models with a short prompt and a sample phrase before saving your choices."
              : "Save a Gemini key to discover models and test your choices."}
          </p>
          {choice && data && (
            <>
              {(["chatModel", "embeddingModel"] as const).map((k) => (
                <label key={k}>
                  {k === "chatModel" ? "Chat model" : "Embedding model"}
                  <select
                    className="form-select"
                    value={choice[k]}
                    disabled={blocked}
                    onChange={(e) => {
                      choose({ ...choice, [k]: e.target.value });
                      setProbe(undefined);
                      setError("");
                      message("");
                    }}
                  >
                    {(k === "chatModel" ? data.chats : data.embeddings).map(
                      (model) => (
                        <option key={model} value={model}>
                          {nice[model] ?? model}
                        </option>
                      ),
                    )}
                  </select>
                  <small>
                    {k === "chatModel"
                      ? "Used for assistant replies."
                      : "768 dimensions · used for products and search queries."}
                  </small>
                </label>
              ))}
              {changed && (
                <div className="warning">
                  <TriangleAlert />A different embedding model requires
                  reindexing the catalogue. Wait for any active refresh to finish.
                </div>
              )}
              <div className="model-buttons">
                <button
                  disabled={blocked}
                  className="btn secondary"
                  onClick={() => run("test")}
                >
                  {button("test")}{" "}
                  {busy === "test" ? "Testing models…" : "Test selected models"}
                </button>
              </div>
              {!probe && (
                <div role="status" className="probe">
                  {["Chat", "Embeddings"].map((name) => (
                    <span className="idle" key={name}>
                      <i />
                      {name}
                      <small>
                        {busy === "test" ? "Checking…" : "Untested"}
                      </small>
                    </span>
                  ))}
                </div>
              )}
              {probe && (
                <div role="status" className="probe">
                  {demo && <small>Simulated checks</small>}
                  {[
                    ["Chat", probe.chatOk],
                    ["Embeddings", probe.embeddingOk],
                  ].map(([name, ok]) => (
                    <span key={String(name)} className={ok ? "ok" : "bad"}>
                      {ok ? <Check /> : <X />}
                      {name} {ok ? "passed" : "failed"}
                    </span>
                  ))}
                  {!good && (
                    <p>
                      Check your key, quota and model access. You can also try a
                      different model.
                    </p>
                  )}
                </div>
              )}
              <div className="model-buttons">
                <button
                  className="btn primary"
                  disabled={
                    blocked || !dirty || !good || (changed && !!count?.forced)
                  }
                  onClick={() => (changed ? setConfirm("save") : run("save"))}
                >
                  {button("save")} Save models
                </button>
                <button
                  className="btn secondary"
                  disabled={!dirty || !!busy || keyBusy}
                  onClick={() => {
                    choose(data.selected);
                    setProbe(undefined);
                    message("");
                  }}
                >
                  Discard
                </button>
              </div>
              {dirty && !good && (
                <small>Both model tests must pass before you can save.</small>
              )}
            </>
          )}
        </article>
        <article className="surface inset connection-test">
          <h2>
            <span className="tile-icon">
              <DatabaseIcon />
            </span>
            pgvector connection
          </h2>
          <p>
            Check the database, read the vector extension version and run a
            cosine distance query.
          </p>
          <button
            className="btn secondary"
            disabled={!!busy || keyBusy}
            onClick={() => run("db")}
          >
            {button("db")} Check connection
          </button>
          {database && (
            <div className="probe" role="status">
              <span className="ok">
                <CheckCheck />
                {demoPrefix}Connected to {database.databaseName}
              </span>
              <small>
                pgvector {database.extensionVersion} · distance{" "}
                {database.distance.toFixed(1)} as expected
              </small>
            </div>
          )}
        </article>
        <article className="surface inset index-panel">
          <h2>
            <span className="tile-icon">
              <Layers3 />
            </span>
            Product embeddings
          </h2>
          <p>
            Refresh every AI vector using the saved embedding model. Manual 3D
            vectors stay unchanged.
          </p>
          {count && (
            <>
              <div className="split">
                <strong>
                  {count.indexed} of {count.total} searchable
                </strong>
                <small>
                  {data?.paused
                    ? "Paused"
                    : pending
                      ? pending + " pending"
                      : count.total
                        ? "Up to date"
                        : "Empty"}
                </small>
              </div>
              <progress value={pct} max="100" aria-label="Indexing progress" />
              <div className="model-buttons">
                {data?.paused && (
                  <button
                    className="btn secondary"
                    disabled={blocked}
                    onClick={() => run("retry")}
                  >
                    {button("retry")} Retry indexing
                  </button>
                )}
                <button
                  className="btn secondary"
                  disabled={blocked || dirty || !count.total || !!count.forced}
                  onClick={() => setConfirm("refresh")}
                >
                  {button("refresh")} Regenerate embeddings
                </button>
              </div>
              {dirty && (
                <small>
                  Save or discard model changes to refresh the index.
                </small>
              )}
            </>
          )}
        </article>
      </div>
      <small className="settings-foot">
        <Cloud />{" "}
        {demo
          ? "This preview does not connect to Gemini or PostgreSQL."
          : "Model choices apply to this database and persist after restart."}
      </small>
      {confirm && (
        <dialog
          ref={dialog}
          onCancel={() => setConfirm(undefined)}
          aria-labelledby="confirm-heading"
        >
          <h2 id="confirm-heading">
            {confirm === "save"
              ? "Switch embedding model?"
              : "Regenerate all embeddings?"}
          </h2>
          <p>
            {demo ? "Simulate processing" : "Send names and descriptions for"}{" "}
            {count?.total} products {demo ? "with" : "to"}{" "}
            {choice?.embeddingModel}. {!demo && "Google API charges may apply."}{" "}
            {confirm === "save"
              ? "Only products indexed with the new model will appear in AI results."
              : "Existing results remain available while each embedding is replaced."}
          </p>
          <div className="model-buttons">
            <button
              className="btn secondary"
              onClick={() => setConfirm(undefined)}
            >
              Cancel
            </button>
            <button
              className="btn primary"
              onClick={() => {
                setConfirm(undefined);
                void run(confirm);
              }}
            >
              {confirm === "save" ? "Save and reindex" : "Regenerate all"}
            </button>
          </div>
        </dialog>
      )}
    </section>
  );
}
