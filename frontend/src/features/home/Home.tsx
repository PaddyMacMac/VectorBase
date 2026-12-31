import { PageIcon } from "../../navigation/PageIcon";
import { useState } from "react";
import {
  ArrowRight,
  AudioLines,
  Database,
  MessageCircle,
  Settings2,
  Orbit,
  Search,
  LayoutGrid,
  Hammer,
  Apple,
  Banana,
  ChevronsRight,
} from "lucide-react";
import { Services } from "./Offer";
import { About, Contact } from "./Sections";
import { Prism } from "../../globe/Prism";
import { journeys, promptFor } from "./journeys";
import splashLanding from "../../assets/splash-landing.webp";

type Props = {
  active: boolean;
  go: (i: number) => void;
  enabled: boolean;
  paused: boolean;
  toggle: () => void;
  search: (text: string) => void;
};
const products = [Hammer, Apple, Banana];

// A schematic, deliberately without made-up cosine scores.
function Signature({ variant }: { variant: number }) {
  return (
    <div className="signature" aria-hidden="true">
      {Array.from({ length: 51 }, (_, i) => {
        const amplitude = Math.abs(
          Math.sin(i * 0.41 + variant) * Math.sin(i * 0.175 + variant),
        );
        return (
          <i
            key={i}
            style={{
              height: 8 + 31 * amplitude,
              animationDelay: (i % 12) * -0.12 + "s",
            }}
          />
        );
      })}
    </div>
  );
}

function Walkthrough({ enabled, search }: Pick<Props, "enabled" | "search">) {
  const [index, set] = useState(0);
  const story = journeys[index];
  const Item = products[index];
  return (
    <section className="journey" aria-labelledby="journey-title">
      <div className="journey-top">
        <h2 id="journey-title">How semantic search works</h2>
        <div className="topics" role="group" aria-label="Choose an example">
          {journeys.map(({ topic }, i) => (
            <button
              key={topic}
              aria-pressed={i === index}
              onClick={() => set(i)}
            >
              {topic}
            </button>
          ))}
        </div>
      </div>
      <div className="sequence" key={index} aria-live="polite">
        <article className="surface">
          <div className="step-line">
            <h3>
              <span className="glyph">
                <Search />
              </span>
              Your question
            </h3>
            <small>01</small>
          </div>
          <div className="query-sketch">
            <Search />
            <span>{story.request}</span>
            <span className="caret" />
          </div>
          <p>
            Start with a task or a description. You don’t need to know the
            product name.
          </p>
        </article>
        <article className="surface">
          <div className="step-line">
            <h3>
              <span className="glyph">
                <AudioLines />
              </span>
              Embedding
            </h3>
            <small>02</small>
          </div>
          <Signature variant={index} />
          <p>
            Gemini turns your words into a list of numbers called a vector.
            Phrases with similar meanings have similar vectors.
          </p>
        </article>
        <article className="surface">
          <div className="step-line">
            <h3>
              <span className="glyph">
                <Database />
              </span>
              Closest match
            </h3>
            <small>03</small>
          </div>
          <div className="match-sketch">
            <Item />
            {story.match}
            <ChevronsRight />
            <span>pgvector</span>
          </div>
          <p>
            PostgreSQL uses pgvector to compare your search with stored product
            vectors. {story.reason}
          </p>
        </article>
      </div>
      <div className="run-row">
        <span>Illustrated example · Your catalogue results may vary.</span>
        <button
          className="link-btn"
          onClick={() => search(promptFor(index, enabled))}
        >
          {enabled ? "Try this search" : "Find by name"}
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}

export function Home({ active, go, enabled, paused, toggle, search }: Props) {
  return (
    <div className="home wrap">
      {active && (
        <section className="hero-frame landing">
          <Prism image={splashLanding} paused={paused} toggle={toggle} />
          <div className="hero-content">
            <h1>
              <span className="page-title">
                <PageIcon view={4} />
                Ask questions.
              </span>
              <em>Get answers from your own data.</em>
            </h1>
            <p>
              Describe what you need in everyday words. See it working on our
              sample shop, then imagine it on your documents and records.
            </p>
            <div className="hero-actions">
              <button className="btn primary" onClick={() => go(1)}>
                Try the demo <ArrowRight />
              </button>
              {enabled ? (
                <button className="btn secondary" onClick={() => go(1)}>
                  <MessageCircle />
                  Ask the assistant
                </button>
              ) : (
                <button className="btn secondary" onClick={() => go(5)}>
                  <Settings2 />
                  Set up Gemini
                </button>
              )}
            </div>
          </div>
        </section>
      )}
      <About />
      <Walkthrough enabled={enabled} search={search} />
      <section className="try" aria-labelledby="try-title">
        <h2 id="try-title">Try it for yourself</h2>
        <p>
          Three ways to explore the sample shop, from everyday questions to the
          maths behind them.
        </p>
        <div className="card-row">
          {(
            [
              [
                0,
                LayoutGrid,
                "Search the catalogue",
                "Describe what something should do and set a price limit.",
              ],
              [
                1,
                MessageCircle,
                "Ask the assistant",
                "Ask in your own words and check the products behind the answer.",
              ],
              [
                2,
                Orbit,
                "Open the vector lab",
                "See how AI measures similarity, using just three numbers.",
              ],
            ] as const
          ).map(([page, Icon, title, text]) => (
            <button className="surface" key={title} onClick={() => go(page)}>
              <span className="card-title">
                <span className="glyph">
                  <Icon />
                </span>
                <strong>{title}</strong>
              </span>
              <span>{text}</span>
            </button>
          ))}
        </div>
      </section>
      <Services />
      <Contact />
    </div>
  );
}
