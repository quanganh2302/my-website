import React from "react";
import "./nexus.css";
import NexusNav from "./NexusNav";
import NexusHero from "./NexusHero";
import NexusAbout from "./NexusAbout";
import NexusProjects from "./NexusProjects";

/* Trang thử nghiệm — route /nexus-lab.
   Toàn bộ nằm trong .nexus-scope => theme crimson KHÔNG rò sang portfolio thật. */
export default function NexusLab() {
  return (
    <div className="nexus-scope">
      <NexusNav />
      <main>
        <NexusHero />
        <NexusAbout />
        <NexusProjects />
      </main>
      <footer style={{ textAlign: "center", padding: "60px 24px", color: "var(--nx-text-muted)", fontSize: 13, borderTop: "1px solid var(--nx-border)" }}>
        Nexus-style lab · nội dung của Lucas Doan · © 2026
      </footer>
    </div>
  );
}
