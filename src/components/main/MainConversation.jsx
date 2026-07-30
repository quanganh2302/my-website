import React from "react";
import { MessageCircle, ShieldCheck, Languages, Palette } from "lucide-react";
import Reveal from "./Reveal";
import "./MainConversation.css";

const cards = [
  {
    icon: MessageCircle,
    title: "File Conversations",
    desc: "Nexus effortlessly analyzes PDFs, links, videos, extracting essential content for insightful results.",
    lines: 3,
  },
  {
    icon: ShieldCheck,
    title: "Privacy Management",
    desc: "Prioritize customer privacy and securely capture leads with Nexus's guaranteed secure environment.",
    lines: 3,
  },
  {
    icon: Languages,
    title: "Multilingual Support",
    desc: "Reach a global audience with Nexus's support for up to 30 languages, offering multilingual capabilities.",
    badges: ["こんにちは！", "Hello!", "Hola!"],
  },
  {
    icon: Palette,
    title: "Chatbot Personalization",
    desc: "Customize your AI chatbot with logos, colors, and messages for a cohesive brand experience.",
    lines: 2,
  },
];

const MainConversation = () => {
  return (
    <section id="conversation" className="m-section conversation">
      <div className="m-section-glow" />
      <div className="m-container">
        <Reveal className="m-section-head">
          <span className="m-eyebrow-pill">
            <MessageCircle />
            CHATGPT LIKE CHAT
          </span>
          <h2 className="m-h2">AI Conversation Partner</h2>
          <p className="m-lead">
            Free, GPT-4-powered alternative to ChatGPT, overcoming its limits
            for enhanced content creation and ideas.
          </p>
        </Reveal>

        <div className="conversation__grid">
          {cards.map((c, i) => (
            <Reveal className="m-surface conversation__card" key={c.title} delay={i * 0.08}>
              <div className="conversation__visual">
                {c.badges ? (
                  <div className="conversation__badges">
                    {c.badges.map((b) => (
                      <span className="conversation__badge" key={b}>{b}</span>
                    ))}
                  </div>
                ) : (
                  <div className="conversation__skeleton">
                    {Array.from({ length: c.lines }).map((_, k) => (
                      <span className="conversation__line" key={k} style={{ width: `${90 - k * 18}%` }} />
                    ))}
                    <span className="conversation__chip"><c.icon size={16} /></span>
                  </div>
                )}
              </div>
              <div className="conversation__text">
                <h4 className="conversation__title">{c.title}</h4>
                <p className="conversation__desc">{c.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};

export default MainConversation;
