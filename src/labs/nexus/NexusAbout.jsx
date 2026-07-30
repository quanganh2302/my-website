import React from "react";
import { Zap, Brain, AppWindow, Code } from "lucide-react";
import { Reveal, RevealGroup, RevealItem } from "./Reveal";
import { about } from "./data";

const ICONS = { brain: Brain, "app-window": AppWindow, code: Code };

/* sparkle rải quanh arc (toạ độ % trong wrapper) */
const SPARKS = [
  { top: "14%", left: "16%", size: 12 },
  { top: "10%", left: "82%", size: 14 },
  { top: "26%", left: "8%", size: 9 },
  { top: "30%", left: "90%", size: 10 },
  { top: "40%", left: "24%", size: 8 },
  { top: "44%", left: "72%", size: 9 },
];

export default function NexusAbout() {
  return (
    <section id="about" className="nx-arc-wrap" style={{ position: "relative", padding: "150px 24px 110px", overflow: "hidden" }}>
      <div className="nx-arc" />
      {SPARKS.map((s, i) => (
        <span key={i} className="nx-spark" style={{ top: s.top, left: s.left }}>
          <svg width={s.size} height={s.size} viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0l2.4 9.6L24 12l-9.6 2.4L12 24l-2.4-9.6L0 12l9.6-2.4z" />
          </svg>
        </span>
      ))}

      <div style={{ position: "relative", zIndex: 2, maxWidth: 1000, margin: "0 auto", textAlign: "center" }}>
        <RevealGroup stagger={0.1}>
          <RevealItem>
            <span className="nx-pill"><Zap size={14} /> {about.eyebrow}</span>
          </RevealItem>
          <RevealItem>
            <h2 className="nx-h2" style={{ marginTop: 22, maxWidth: 760, marginInline: "auto" }}>{about.title}</h2>
          </RevealItem>
          <RevealItem>
            <p className="nx-lead" style={{ maxWidth: 560, margin: "18px auto 0" }}>{about.subtitle}</p>
          </RevealItem>
        </RevealGroup>

        {/* 3 cột icon */}
        <RevealGroup stagger={0.12} delay={0.1} className="nx-about-cols"
          style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 40, marginTop: 90, textAlign: "left" }}>
          {about.columns.map((c) => {
            const Icon = ICONS[c.icon] || Code;
            return (
              <RevealItem key={c.title}>
                <div className="nx-icon-badge" style={{ marginBottom: 18 }}><Icon size={20} /></div>
                <h3 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>{c.title}</h3>
                <p style={{ color: "var(--nx-text-dim)", fontSize: 15, lineHeight: 1.55 }}>{c.desc}</p>
              </RevealItem>
            );
          })}
        </RevealGroup>

        {/* timeline ngắn (career history) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24, marginTop: 70, textAlign: "left" }}>
          {about.timeline.map((t, i) => (
            <Reveal key={i} delay={i * 0.08}>
              <div className="nx-card" style={{ padding: 20, height: "100%" }}>
                <p style={{ color: "var(--nx-text-dim)", fontSize: 14, lineHeight: 1.6 }}>{t}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
