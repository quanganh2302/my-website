import React from "react";
import {
  Blocks, FileText, Link2, Network, ArrowUp,
  Smartphone, Braces, Languages,
} from "lucide-react";
import Reveal from "./Reveal";
import "./MainChatbots.css";

const cards = [
  { icon: Smartphone, title: "Mobile Apps", desc: "Carry Nexus in your pocket, staying connected to real-time insights and collaborative tools on the go." },
  { icon: Braces, title: "API", desc: "Seamlessly weave Nexus's capabilities into your applications, enriching them with real-time data and creative assets." },
  { icon: Languages, title: "Multilingual Capabilities", desc: "Break language barriers and engage with global audiences effortlessly, courtesy of Nexus's multilingual prowess." },
];

const MainChatbots = () => {
  return (
    <section id="chatbots" className="m-section chatbots">
      <div className="m-section-glow" />
      <div className="m-container">
        <Reveal className="m-section-head">
          <span className="m-eyebrow-pill">
            <Blocks />
            NO-CODE AI CHATBOT BUILDER
          </span>
          <h2 className="m-h2">Build no-code AI chatbots</h2>
          <p className="m-lead">
            Train ChatGPT on your own data and build smarter AI chatbots for
            your website. Make customer interactions your strong suit using Nexus.
          </p>
        </Reveal>

        <div className="chatbots__mocks">
          <Reveal className="m-surface chatbots__mock">
            <div className="chatbots__steps">
              {[
                { icon: FileText, label: "Upload file", active: true },
                { icon: Link2, label: "Enter a link" },
                { icon: Network, label: "Add sitemap" },
              ].map((s) => (
                <div className={"chatbots__step" + (s.active ? " is-active" : "")} key={s.label}>
                  <span className="chatbots__step-icon"><s.icon size={16} /></span>
                  {s.label}
                </div>
              ))}
            </div>
            <div className="chatbots__input">
              <span>Data upload</span>
              <span className="chatbots__send"><ArrowUp size={15} /></span>
            </div>
          </Reveal>

          <Reveal className="m-surface chatbots__mock" delay={0.1}>
            <div className="chatbots__nodes">
              {Array.from({ length: 5 }).map((_, i) => (
                <span className="chatbots__node" key={i} style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
              <span className="chatbots__line" />
            </div>
            <div className="chatbots__input">
              <span>Integration</span>
              <span className="chatbots__send"><ArrowUp size={15} /></span>
            </div>
          </Reveal>
        </div>

        <div className="m-divider chatbots__divider" />

        <div className="chatbots__cards">
          {cards.map((c, i) => (
            <Reveal className="chatbots__card" key={c.title} delay={i * 0.1}>
              <span className="chatbots__card-icon"><c.icon size={22} /></span>
              <h4 className="chatbots__card-title">{c.title}</h4>
              <p className="chatbots__card-desc">{c.desc}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};

export default MainChatbots;
