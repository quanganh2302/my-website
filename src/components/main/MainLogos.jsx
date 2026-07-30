import React from "react";
import Reveal from "./Reveal";
import { useLang } from "@/i18n/LanguageContext";
import "./MainLogos.css";

/* Tech stack (dạng chữ, chưa dùng icon) */
const logos = [
  "Python", "C#", ".NET", "React", "TypeScript", "JavaScript",
  "OpenCV", "PyTorch", "Next.js", "Node.js", "Tailwind", "Docker",
  "WPF", "YOLO", "Blender", "Git",
];

const MainLogos = () => {
  const { t } = useLang();
  const track = [...logos, ...logos];
  return (
    <section className="logos">
      <div className="m-container">
        <Reveal>
          <p className="logos__caption">{t("Technologies I build with", "Công nghệ tôi sử dụng")}</p>
        </Reveal>
        <div className="logos__mask">
          <div className="logos__track">
            {track.map((name, i) => (
              <span className="logos__item" key={i}>
                {name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default MainLogos;
