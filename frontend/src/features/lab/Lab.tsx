import { Orbit } from "lucide-react";
import { useState, type FormEvent } from "react";
import { errorMessage } from "../../shared/lib/errors";
import { api, xyz, type Hit } from "../../api/api";
import { Coordinates } from "../search/Coordinates";
import { Results } from "../search/Results";
import { icon } from "../../shared/ui/symbols";
export function Lab() {
  const [hits, setHits] = useState<Hit[]>(),
    [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setHits(undefined);
    const f = new FormData(e.currentTarget);
    try {
      setHits(await api.manual(xyz(f), Number(f.get("limit"))));
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="surface inset">
      <h2>
        <Orbit />
        Manual vector search
      </h2>
      <p>
        Start with [1, 1, 0], then change Z to 5 and run the search again. Only
        products with manual coordinates take part. This experiment does not use
        Gemini.
      </p>
      <form className="lab" onSubmit={run}>
        <Coordinates />
        <label>
          Results
          <select name="limit" defaultValue="5" className="form-select">
            {[1, 3, 5, 10, 20].map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
        <button disabled={busy} className="btn primary">
          {icon("search")} Run search
        </button>
      </form>
      {err && <p role="alert">{err}</p>}
      {hits && <Results hits={hits} />}
    </section>
  );
}
