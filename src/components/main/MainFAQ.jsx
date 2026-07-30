import React, { useState } from "react";
import { Plus } from "lucide-react";
import Reveal from "./Reveal";
import "./MainFAQ.css";

const faqs = [
  {
    q: "How do I get started with Nexus AI?",
    a: "Create a free account, connect your data sources, and you can start chatting with your documents within minutes — no setup or code required.",
  },
  {
    q: "What types of content can Nexus AI generate?",
    a: "From blog posts and newsletters to code snippets, digital art, and multilingual copy — Nexus adapts to almost any content workflow.",
  },
  {
    q: "Is there a limit on API usage for free accounts?",
    a: "Free accounts include a generous monthly quota. Paid plans raise the limits and unlock GPT-4 powered generation.",
  },
  {
    q: "Can Nexus AI integrate with my existing tools?",
    a: "Yes — Nexus connects with Figma, Webflow, Framer and more, so it fits neatly into the stack your team already uses.",
  },
  {
    q: "How does Nexus AI ensure the security of my data?",
    a: "Your data is encrypted in transit and at rest, kept in a secure environment, and never used to train third-party models.",
  },
];

const MainFAQ = () => {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="m-section faq">
      <div className="m-section-glow" />
      <div className="m-container faq__inner">
        <Reveal className="faq__head" x={-30} y={0}>
          <h2 className="m-h2">Frequently Asked Questions</h2>
        </Reveal>

        <Reveal className="faq__list" delay={0.1} x={30} y={0}>
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <div className={"faq__item" + (isOpen ? " is-open" : "")} key={f.q}>
                <button
                  className="faq__q"
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                >
                  <span>{f.q}</span>
                  <Plus className="faq__icon" size={22} />
                </button>
                <div className="faq__a-wrap">
                  <p className="faq__a">{f.a}</p>
                </div>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
};

export default MainFAQ;
