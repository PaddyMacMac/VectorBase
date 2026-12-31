import { useEffect, useRef, useState, type FormEvent } from "react";
import { errorMessage } from "../../shared/lib/errors";
import { api, demo, money, type Hit, type Turn, type Status } from "../../api/api";
import { Budget } from "./Budget";
import { icon } from "../../shared/ui/symbols";
type Message = Turn & { sources?: Hit[] };
export function Chat({ status }: { status: Status }) {
  const [messages, setMessages] = useState<Message[]>([]),
    [q, setQ] = useState(""),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, busy]);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = q.trim();
    if (busy || !text) return;
    const budget = new FormData(e.currentTarget).get("budget");
    const user: Message = { role: "user", text };
    setMessages([...messages, user]);
    setQ("");
    setBusy(true);
    setErr("");
    try {
      const answer = await api.chat(
        text,
        messages
          .slice(-6)
          .map(({ role, text }) => ({ role, text: text.slice(0, 2000) })),
        budget ? Number(budget) : undefined,
      );
      setMessages([
        ...messages,
        user,
        { role: "assistant", text: answer.reply, sources: answer.sources },
      ]);
    } catch (e) {
      setErr(errorMessage(e));
      setQ(text);
      setMessages(messages);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="surface inset chat">
      <div className="split">
        <h2>{icon("stars")} Ask about the catalogue</h2>
        <button
          className="btn secondary"
          aria-label="Clear chat"
          title="Clear chat"
          disabled={busy || !messages.length}
          onClick={() => {
            setMessages([]);
            setErr("");
            setQ("");
          }}
        >
          {icon("arrow-counterclockwise")} <span>Clear chat</span>
        </button>
      </div>
      <p>
        {!status.enabled
          ? "Connect Gemini in AI Settings to ask questions about your catalogue."
          : demo
            ? "Try a sample question. The offline preview uses local matches and example replies."
            : "Gemini receives your question, matching products and up to six recent messages. Open the sources to check prices and details."}
      </p>
      <div className="transcript" aria-live="polite">
        {!messages.length && (
          <div className="suggest">
            {[
              "Which fruit costs under £1?",
              "What can I use to drive nails?",
              "What can I put in a smoothie?",
            ].map((s) => (
              <button className="btn secondary" key={s} onClick={() => setQ(s)}>
                {s} {icon("arrow-up-right")}
              </button>
            ))}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={"message " + m.role}>
            <b>
              {m.role === "user" ? "You" : demo ? "Sample answer" : "Gemini"}
            </b>
            <div>{m.text}</div>
            {!!m.sources?.length && (
              <details>
                <summary>{m.sources.length} retrieved products</summary>
                {m.sources.map((s) => (
                  <p key={s.id}>
                    {s.name} · {money(s.price)}
                  </p>
                ))}
              </details>
            )}
          </div>
        ))}
        {busy && (
          <p className="thinking">{icon("stars")} Checking your catalogue…</p>
        )}
      </div>
      {err && <p role="alert">{err}</p>}
      <form className="compose" onSubmit={send}>
        <label>
          Ask a question
          <input
            className="form-control"
            placeholder="Ask about a product or compare prices…"
            required
            maxLength={600}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <Budget />
        <button
          disabled={busy || !status.enabled || !q.trim()}
          className="btn primary"
        >
          {icon("send")} Send
        </button>
      </form>
      <div ref={end} />
    </section>
  );
}
