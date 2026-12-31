import { Bot, Plug, Search, BookOpen } from "lucide-react";

const services = [
  {
    icon: Search,
    title: "Semantic search",
    text: "Customers describe what they need and find it, even without the right keywords.",
  },
  {
    icon: BookOpen,
    title: "RAG assistants",
    text: "Answers drawn from your own documents and data, so your team can check the source.",
  },
  {
    icon: Plug,
    title: "MCP integrations",
    text: "Connect AI assistants to your systems through one standard, controlled interface.",
  },
  {
    icon: Bot,
    title: "Agents and workflows",
    text: "Automate multi-step tasks, with people approving the decisions that matter.",
  },
] as const;

export const Services = () => (
  <section
    className="offer page-section"
    id="section-services"
    aria-labelledby="offer-title"
  >
    <h2 id="offer-title">What we can build for you</h2>
    <div className="offer-grid">
      {services.map(({ icon: Icon, title, text }) => (
        <article className="surface" key={title}>
          <header className="card-title">
            <span className="glyph">
              <Icon />
            </span>
            <h3>{title}</h3>
          </header>
          <p>{text}</p>
        </article>
      ))}
    </div>
    <p>
      This demo shows semantic search and RAG. MCP integrations and agents are
      built as part of client projects.
    </p>
  </section>
);
