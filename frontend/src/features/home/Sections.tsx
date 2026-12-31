import { Lightbulb, Mail, Rocket, SearchCheck } from "lucide-react";

const facts = [
  {
    icon: Lightbulb,
    title: "The problem",
    text: "Useful answers hide in product lists, policies, manuals and emails. Keyword search misses them when people use different words.",
  },
  {
    icon: SearchCheck,
    title: "What VectorBase does",
    text: "It matches what you mean, answers in plain language and shows the records behind each answer so you can check it.",
  },
  {
    icon: Rocket,
    title: "How a project works",
    text: "We agree one problem and what data may be used, build a small pilot and test it with you before going further.",
  },
] as const;

export const About = () => (
  <section className="about" aria-labelledby="about-title">
    <h2 id="about-title">Find answers, not just keywords</h2>
    <p>
      VectorBase is a working demonstration from ClaireTech.uk for businesses
      and organisations whose people struggle to find information.
    </p>
    <div className="card-row">
      {facts.map(({ icon: Icon, title, text }) => (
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
  </section>
);

export const Contact = () => (
  <section className="contact surface" aria-labelledby="contact-title">
    <h2 id="contact-title">Ready to try it with your own data?</h2>
    <p>
      Tell us what your people need to find. We will suggest a small, practical
      first step.
    </p>
    <a
      className="btn primary"
      href="https://clairetech.uk/contact"
      target="_blank"
      rel="noopener noreferrer"
    >
      <Mail /> Open the Contact Form
    </a>
  </section>
);
