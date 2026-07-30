import React from "react";
import { Sparkles, Play, Send } from "lucide-react";
import { motion } from "motion/react";
import { RevealGroup, RevealItem } from "./Reveal";
import { hero } from "./data";

/* Mockup "dev dashboard" giả lập — nội dung về Lucas, thuần trang trí.
   Bố cục lấy cảm hứng từ hero Nexus: khung cửa sổ + sidebar + panels. */
function DashboardMockup() {
  return (
    <div className="nx-mockup" style={{ width: "100%", maxWidth: 1140, margin: "0 auto" }}>
      {/* title bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "12px 16px", borderBottom: "1px solid var(--nx-border)" }}>
        <span className="nx-mockup-dot" />
        <span className="nx-mockup-dot" />
        <span className="nx-mockup-dot" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "240px 1fr", minHeight: 430 }} className="nx-mock-grid">
        {/* sidebar */}
        <aside style={{ borderRight: "1px solid var(--nx-border)", padding: 18, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 22, height: 22, borderRadius: 6, background: "linear-gradient(180deg,var(--nx-red-500),var(--nx-red-900))", display: "grid", placeItems: "center", color: "#fff", fontSize: 12, fontWeight: 700 }}>L</span>
            <span style={{ fontWeight: 600, fontSize: 14 }}>Lucas Doan</span>
          </div>
          {["Overview", "Skills", "Projects", "Experience"].map((t, i) => (
            <div key={t} style={{ fontSize: 13, color: i === 0 ? "#fff" : "var(--nx-text-dim)", padding: "7px 10px", borderRadius: 8, background: i === 0 ? "rgba(255,255,255,0.05)" : "transparent" }}>
              {t}
            </div>
          ))}
          <div style={{ marginTop: "auto", fontSize: 12, color: "var(--nx-text-muted)" }}>Ha Noi, Vietnam</div>
        </aside>

        {/* main */}
        <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
          {/* skills usage */}
          <div className="nx-mock-panel" style={{ padding: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Skills overview</div>
            {[
              ["Python · Computer Vision", 90],
              ["C# / .NET Desktop", 85],
              ["React / Front-end", 80],
            ].map(([label, pct]) => (
              <div key={label} style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--nx-text-dim)", marginBottom: 5 }}>
                  <span>{label}</span><span>{pct}%</span>
                </div>
                <div className="nx-progress"><span style={{ width: `${pct}%` }} /></div>
              </div>
            ))}
          </div>

          {/* bottom row */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div className="nx-mock-panel" style={{ padding: 14 }}>
              <div style={{ fontSize: 12, color: "var(--nx-text-muted)", marginBottom: 8 }}>Featured project</div>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Point Data · Intelligent Processing</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {["C#", "Python", "PyTorch", "OpenCV"].map((t) => (
                  <span key={t} className="nx-chip" style={{ borderColor: "rgba(255,72,109,0.4)", color: "var(--nx-red-200)" }}>{t}</span>
                ))}
              </div>
            </div>
            <div className="nx-mock-panel" style={{ padding: 14 }}>
              <div style={{ fontSize: 12, color: "var(--nx-text-muted)", marginBottom: 8 }}>Currently</div>
              <div style={{ fontSize: 13, lineHeight: 1.5, color: "var(--nx-text-dim)" }}>
                MSc Computer Science · building automation & vision systems.
              </div>
            </div>
          </div>

          {/* fake input */}
          <div className="nx-mock-panel" style={{ padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 13, color: "var(--nx-text-muted)" }}>Ask me anything about my work…</span>
            <Send size={16} style={{ color: "var(--nx-red)" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function NexusHero() {
  return (
    <section id="hero" style={{ position: "relative", paddingTop: 150, paddingBottom: 90, overflow: "hidden" }}>
      <div className="nx-glow-top" />
      <div className="nx-dotgrid" style={{ height: 720 }} />

      <div style={{ position: "relative", zIndex: 2, maxWidth: 980, margin: "0 auto", padding: "0 24px", textAlign: "center" }}>
        <RevealGroup stagger={0.12}>
          <RevealItem>
            <span className="nx-pill">
              <Sparkles size={15} /> {hero.badge}
            </span>
          </RevealItem>

          <RevealItem hero>
            <h1 className="nx-h1" style={{ marginTop: 22 }}>
              {hero.titleLead} <span className="nx-gradient">{hero.titleGradient}</span>
            </h1>
          </RevealItem>

          <RevealItem>
            <p className="nx-lead" style={{ maxWidth: 640, margin: "20px auto 0" }}>
              {hero.subtitle}
            </p>
          </RevealItem>

          <RevealItem>
            <div style={{ display: "flex", gap: 14, justifyContent: "center", marginTop: 34, flexWrap: "wrap" }}>
              <a href={hero.primaryCta.href} className="nx-btn nx-btn-dark">{hero.primaryCta.label}</a>
              <a href={hero.secondaryCta.href} className="nx-btn nx-btn-ghost"><Play size={15} /> {hero.secondaryCta.label}</a>
            </div>
          </RevealItem>
        </RevealGroup>
      </div>

      {/* Mockup dashboard nổi */}
      <motion.div
        initial={{ opacity: 0, y: 60 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ type: "spring", stiffness: 350, damping: 30, mass: 1, delay: 0.25 }}
        style={{ position: "relative", zIndex: 2, marginTop: 64, padding: "0 24px" }}
      >
        <DashboardMockup />
      </motion.div>
    </section>
  );
}
