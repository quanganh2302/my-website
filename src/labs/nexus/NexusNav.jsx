import React, { useEffect, useState } from "react";
import { navItems } from "./data";

export default function NexusNav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        zIndex: 50,
        transition: "all .3s ease",
        padding: scrolled ? "10px 0" : "18px 0",
        background: scrolled ? "rgba(4,1,2,0.72)" : "transparent",
        backdropFilter: scrolled ? "blur(10px)" : "none",
        borderBottom: scrolled ? "1px solid var(--nx-border)" : "1px solid transparent",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "0 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Logo */}
        <a href="#hero" style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none" }}>
          <span
            aria-hidden
            style={{
              width: 26, height: 26, borderRadius: 8,
              display: "grid", placeItems: "center",
              background: "linear-gradient(180deg, var(--nx-red-500), var(--nx-red-900))",
              color: "#fff", fontWeight: 700, fontSize: 15,
            }}
          >
            L
          </span>
          <span style={{ color: "#fff", fontWeight: 600, fontSize: 17 }}>Lucas Doan</span>
        </a>

        {/* Menu */}
        <div className="nx-nav-links" style={{ display: "flex", gap: 30 }}>
          {navItems.map((it) => (
            <a
              key={it.name}
              href={it.href}
              style={{ color: "var(--nx-text-dim)", fontSize: 15, textDecoration: "none", transition: "color .2s" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#fff")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "var(--nx-text-dim)")}
            >
              {it.name}
            </a>
          ))}
        </div>

        {/* CTA */}
        <a href="#contact" className="nx-btn nx-btn-primary" style={{ padding: "8px 18px", fontSize: 14 }}>
          Get in touch
        </a>
      </div>
    </nav>
  );
}
