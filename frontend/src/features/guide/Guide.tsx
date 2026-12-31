import { icon } from "../../shared/ui/symbols";
import { Bot, Plug, ClipboardCheck, ShieldCheck, Network, Database, Layers3, MessagesSquare, BookOpen, Milestone, BrainCircuit, TextSearch } from "lucide-react";
import { useState } from "react";
import { demo, distance } from "../../api/api";
export function Guide({ open }: { open: () => void }) {
  const [tool, setTool] = useState(false);
  const d = distance([1, 0.9, 0], tool ? [0, 0.1, 1] : [0.9, 1, 0]);
  const angle = Math.acos(1 - d),
    x = 34 + 150 * Math.cos(angle),
    y = 180 - 150 * Math.sin(angle);
  return (
    <section className="guide">
      <section className="surface inset">
        <h2>
          <BrainCircuit />
          From catalogue to conversation
        </h2>
        <div className="guide-grid">
          <article>
            <h3>
              <Layers3 />
              Encode
            </h3>
            <p>
              With Gemini enabled, Spring AI sends new or changed product text
              for embedding. The embedding model returns 768 numbers. Changing a
              price alone leaves that vector intact.
            </p>
          </article>
          <article>
            <h3>
              <Database />
              Retrieve
            </h3>
            <p>
              The same model converts your search into a vector. PostgreSQL
              applies your price cap and uses pgvector to rank nearby products
              by cosine distance.
            </p>
          </article>
          <article>
            <h3>
              <MessagesSquare />
              Answer
            </h3>
            <p>
              The assistant gives Gemini up to eight retrieved products as
              evidence. This is retrieval-augmented generation (RAG). Check the
              sources before relying on a price or a claim.
            </p>
          </article>
        </div>
      </section>
      <div className="surface inset example">
        <div>
          <h2>
            <Milestone />
            Why direction matters
          </h2>
          <p>
            Compare the sample vector for Apple with Banana or Hammer. A smaller
            angle means a closer match. These three numbers make the geometry
            visible. Live AI search compares 768 numbers for each product.
          </p>
          <div className="d-flex gap-2 mt-3">
            {["Banana", "Hammer"].map((s, i) => (
              <button
                key={s}
                className={"btn " + (tool === !!i ? "primary" : "secondary")}
                aria-pressed={tool === !!i}
                onClick={() => setTool(!!i)}
              >
                {s}
              </button>
            ))}
          </div>
          <p className="reading">
            <b>{d.toFixed(4)}</b> cosine distance ·{" "}
            {((angle * 180) / Math.PI).toFixed(1)}°
          </p>
          <button className="link-btn" onClick={open}>
            Open vector lab {icon("arrow-right")}
          </button>
        </div>
        <svg
          viewBox="0 0 290 220"
          role="img"
          aria-label="Angle between the two example vectors"
        >
          <path
            d="M34 30 A150 150 0 0 1 184 180 M34 80 A100 100 0 0 1 134 180 M34 130 A50 50 0 0 1 84 180"
            stroke="var(--lineStrong)"
            fill="none"
            strokeDasharray="3 4"
          />
          <path
            d={`M34 180L184 180A150 150 0 0 0 ${x} ${y}Z`}
            fill="var(--tint)"
          />
          <path d={`M34 180L${x} ${y}`} stroke="var(--brand)" strokeWidth="3" />
          <path d="M34 180H184" stroke="var(--rose)" strokeWidth="3" />
          <text x={x + 4} y={y - 7} fill="var(--brand)">
            {tool ? "Hammer" : "Banana"}
          </text>
          <text x="184" y="199" fill="var(--rose)">
            Apple
          </text>
        </svg>
      </div>
      <section className="surface inset">
        <h2>
          <BookOpen />
          What powers this demo
        </h2>
        <div className="guide-grid">
          <article>
            <h3>
              <TextSearch />
              Language model
            </h3>
            <p>
              Gemini writes replies. Its separate embedding model represents the
              meaning of a question or description.
            </p>
          </article>
          <article>
            <h3>
              <ShieldCheck />
              Guardrails
            </h3>
            <p>
              Database filters enforce a maximum price. The assistant cannot
              edit products. These limits still leave room for mistakes in
              generated answers.
            </p>
          </article>
          <article>
            <h3>
              <Network />
              Workflow
            </h3>
            <p>
              Each question follows a fixed sequence. The app retrieves records
              and supplies them to the model. The model cannot choose extra
              actions.
            </p>
          </article>
        </div>
      </section>
      <section className="surface inset">
        <h2>Taking it further for your business</h2>
        <p>
          These are not in this demo. They show what a client project could add.
        </p>
        <div className="guide-grid">
          <article>
            <h3>
              <Bot />
              Multiple agents
            </h3>
            <p>
              A shopping assistant could ask one agent to compare features and
              another to check availability.
            </p>
          </article>
          <article>
            <h3>
              <Plug />
              MCP tools
            </h3>
            <p>
              A Model Context Protocol server could expose a stock lookup so the
              assistant could check a warehouse.
            </p>
          </article>
          <article>
            <h3>
              <ClipboardCheck />
              Review bots
            </h3>
            <p>
              A second pass could compare each claim with retrieved records and
              flag unsupported statements for review.
            </p>
          </article>
        </div>
      </section>
      <p>
        {demo
          ? "You are in the offline preview. It uses local word matching and sample responses to illustrate the live features."
          : "Without a Gemini key, manual vectors and the product catalogue remain available."}
      </p>
    </section>
  );
}
