import React from "react";
import { Share2, ArrowUpRight } from "lucide-react";
import Reveal from "./Reveal";
import { LOGOS } from "./assets";
import "./MainIntegrations.css";

const items = [
  { name: "Better Stack", desc: "Optimize development with the Better Stack." },
  { name: "Baselime", desc: "Streamline design with the Baselime platform." },
  { name: "Axiom", desc: "Enhance data management with the Axiom platform." },
  { name: "Figma", desc: "Fuel creativity with the Figma platform." },
  { name: "Webflow", desc: "Elevate design with the Webflow platform." },
  { name: "Framer", desc: "Revolutionize design with the Framer platform." },
];

const MainIntegrations = () => {
  return (
    <section id="integrations" className="m-section integrations">
      <div className="m-section-glow" />
      <div className="m-container">
        <Reveal className="m-section-head">
          <span className="m-eyebrow-pill">
            <Share2 />
            BRING YOUR WORK TOGETHER
          </span>
          <h2 className="m-h2">Connect your tools</h2>
          <p className="m-lead">
            Through our advanced AI technology, plug Nexus into the apps your
            team already relies on and keep everything in sync.
          </p>
        </Reveal>

        <div className="integrations__grid">
          {items.map((it, i) => (
            <Reveal className="m-surface integrations__card" key={it.name} delay={(i % 3) * 0.08}>
              <div className="integrations__top">
                <span className="integrations__logo">
                  <img src={LOGOS[it.name]} alt={it.name} loading="lazy" />
                </span>
                <span className="integrations__title">{it.name}</span>
                <ArrowUpRight className="integrations__arrow" size={18} />
              </div>
              <p className="integrations__desc">{it.desc}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};

export default MainIntegrations;
