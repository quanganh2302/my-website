import React from "react";
import { ExternalLink, Github, ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { Reveal } from "./Reveal";
import { projects } from "./data";

const spring = { type: "spring", stiffness: 350, damping: 30, mass: 1 };

function TagRow({ tags }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {tags.map((t) => (
        <span key={t} className="nx-chip" style={{ borderColor: "var(--nx-border-strong)", color: "var(--nx-text-dim)" }}>{t}</span>
      ))}
    </div>
  );
}

function Links({ p }) {
  return (
    <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
      {p.demoUrl && p.demoUrl !== "#" && (
        <a href={p.demoUrl} target="_blank" rel="noopener noreferrer" className="nx-btn nx-btn-primary" style={{ padding: "9px 18px", fontSize: 14 }}>
          Live demo <ExternalLink size={15} />
        </a>
      )}
      {p.githubUrl && p.githubUrl !== "#" && (
        <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--nx-text-dim)", display: "inline-flex", alignItems: "center", gap: 6, fontSize: 14, textDecoration: "none" }}>
          <Github size={17} /> Code
        </a>
      )}
    </div>
  );
}

function ImageFrame({ src, alt }) {
  return (
    <div className="nx-mockup" style={{ padding: 10 }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(60% 60% at 50% 0%, rgba(255,72,109,0.14), transparent 70%)", pointerEvents: "none" }} />
      <img src={src} alt={alt} loading="lazy"
        style={{ width: "100%", borderRadius: 10, display: "block", position: "relative", zIndex: 1, aspectRatio: "16/10", objectFit: "cover" }} />
    </div>
  );
}

function FeaturedRow({ p, flip }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 56, alignItems: "center" }} className="nx-feature-row">
      <motion.div
        initial={{ opacity: 0, x: flip ? 60 : -60 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={spring}
        style={{ order: flip ? 2 : 1 }}
      >
        {p.eyebrow && <div className="nx-eyebrow" style={{ marginBottom: 12 }}>{p.eyebrow}</div>}
        <h3 className="nx-h2" style={{ fontSize: 34, marginBottom: 16 }}>{p.title}</h3>
        <p className="nx-lead" style={{ marginBottom: 20 }}>{p.description}</p>
        <div style={{ marginBottom: 24 }}><TagRow tags={p.tags} /></div>
        <Links p={p} />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: flip ? -60 : 60 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={spring}
        style={{ order: flip ? 1 : 2 }}
      >
        <ImageFrame src={p.image} alt={p.title} />
      </motion.div>
    </div>
  );
}

function GridCard({ p }) {
  return (
    <div className="nx-card" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div style={{ height: 170, overflow: "hidden" }}>
        <img src={p.image} alt={p.title} loading="lazy"
          style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .5s" }}
          onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.08)")}
          onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")} />
      </div>
      <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12, flex: 1 }}>
        <TagRow tags={p.tags.slice(0, 4)} />
        <h4 style={{ fontSize: 17, fontWeight: 600 }}>{p.title}</h4>
        <p style={{ color: "var(--nx-text-dim)", fontSize: 13.5, lineHeight: 1.55, flex: 1 }}>{p.description}</p>
        <Links p={p} />
      </div>
    </div>
  );
}

export default function NexusProjects() {
  const featured = projects.filter((p) => p.featured);
  const rest = projects.filter((p) => !p.featured);

  return (
    <section id="projects" style={{ position: "relative", padding: "110px 24px" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <Reveal style={{ textAlign: "center", marginBottom: 20 }}>
          <span className="nx-pill">Selected work</span>
          <h2 className="nx-h2" style={{ marginTop: 20 }}>Featured <span className="nx-gradient">Projects</span></h2>
          <p className="nx-lead" style={{ maxWidth: 620, margin: "16px auto 0" }}>
            A mix of industrial vision/measurement systems and web products. Below are a few highlights — the rest follow.
          </p>
        </Reveal>

        {/* Featured xen kẽ */}
        <div style={{ display: "flex", flexDirection: "column", gap: 110, marginTop: 90 }}>
          {featured.map((p, i) => (
            <FeaturedRow key={p.id} p={p} flip={i % 2 === 1} />
          ))}
        </div>

        <div className="nx-divider" style={{ margin: "110px 0 60px" }} />

        {/* Phần còn lại: lưới */}
        <Reveal style={{ textAlign: "center", marginBottom: 40 }}>
          <h3 style={{ fontSize: 24, fontWeight: 600 }}>More projects</h3>
        </Reveal>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24 }} className="nx-grid">
          {rest.map((p, i) => (
            <Reveal key={p.id} delay={(i % 3) * 0.08}><GridCard p={p} /></Reveal>
          ))}
        </div>

        <div style={{ textAlign: "center", marginTop: 60 }}>
          <a href="https://github.com/quanganh2302" target="_blank" rel="noopener noreferrer" className="nx-btn nx-btn-ghost">
            Check my GitHub <ArrowRight size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}
