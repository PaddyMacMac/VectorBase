import { errorMessage } from "../../shared/lib/errors";
import { useRef, useState } from "react";
import {
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  LockKeyhole,
  FlaskConical,
} from "lucide-react";
import { api, demo } from "../../api/api";

type Props = {
  disabled: boolean;
  working: (value: boolean) => void;
  saved: () => void;
};
export function KeyForm({ saved, working, disabled }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [visible, show] = useState(false);
  const [ready, setReady] = useState(false);
  const [tested, setTested] = useState(false);
  const [note, message] = useState("");
  const [error, fail] = useState("");
  function edited() {
    setReady(!!input.current?.value.trim());
    setTested(false);
    message("");
    fail("");
  }
  async function send(save: boolean) {
    const field = input.current;
    if (!field || disabled || !field.value.trim() || (save && !tested)) return;
    working(true);
    message(save ? "Saving key…" : "Checking model access…");
    fail("");
    show(false);
    try {
      const found = await api.key(field.value.trim(), save);
      if (save) {
        field.value = "";
        setReady(false);
        saved();
      }
      setTested(!save);
      message(
        (demo ? "Sample · " : "") +
          (save ? (demo ? "Save simulated." : "Key saved.") : "Key accepted.") +
          " " +
          found.chats.length +
          " chat and " +
          found.embeddings.length +
          " embedding models found.",
      );
    } catch (e) {
      setTested(false);
      message("");
      fail(errorMessage(e));
    } finally {
      working(false);
    }
  }
  return (
    <div className="key-form">
      <label htmlFor="api-key">Gemini API key</label>
      <div className="key-line">
        <input
          ref={input}
          id="api-key"
          className="form-control"
          type={visible ? "text" : "password"}
          spellCheck={false}
          autoComplete="off"
          onChange={edited}
          disabled={disabled}
          readOnly={demo}
          onKeyDown={(e) => {
            if (e.key === "Enter") void send(false);
          }}
          placeholder={
            demo ? "Choose the sample key below" : "Paste your Gemini key"
          }
        />
        <button
          type="button"
          disabled={disabled}
          aria-label={visible ? "Hide key" : "Show key"}
          onClick={() => show(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </button>
      </div>
      {demo && (
        <button
          className="link-btn"
          disabled={disabled}
          onClick={() => {
            input.current!.value = "vectorbase-sample-key";
            edited();
          }}
        >
          <FlaskConical />
          Use sample key
        </button>
      )}
      <div className="model-buttons">
        <button
          className="btn secondary"
          disabled={disabled || !ready}
          onClick={() => send(false)}
        >
          <ShieldCheck />
          Test key
        </button>
        <button
          className="btn primary"
          disabled={disabled || !tested}
          onClick={() => send(true)}
        >
          <KeyRound />
          Save securely
        </button>
      </div>
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      {note && <p role="status">{note}</p>}
      <div className="vault">
        <LockKeyhole />
        <div>
          <strong>
            {demo
              ? "How saving works on Windows"
              : "Encrypted for your Windows account"}
          </strong>
          <p>
            {demo
              ? "The installed app uses Windows DPAPI. This preview accepts a sample value only and saves nothing."
              : "Saving replaces the saved key and starts indexing pending products. Names and descriptions go to Gemini. API charges may apply."}
          </p>
        </div>
      </div>
    </div>
  );
}
