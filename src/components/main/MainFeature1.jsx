import React from "react";
import { motion } from "motion/react";
import { Layers, LayoutDashboard, Factory, Eye } from "lucide-react";
import Reveal from "./Reveal";
import { IMG } from "./assets";
import { useLang } from "@/i18n/LanguageContext";
import "./MainFeature1.css";

/* Sparkle sao 4 cánh (path gốc Nexus) */
const Star = ({ color }) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M 12 0 C 12.234 6.528 17.472 11.766 24 12 C 17.472 12.234 12.234 17.472 12 24 C 11.766 17.472 6.528 12.234 0 12 C 6.528 11.766 11.766 6.528 12 0 Z"
      fill={color}
    />
  </svg>
);

/* Sao nhỏ li ti rải trong vòm (tái hiện canvas particle của Nexus):
   mỗi sao TRÔI theo vector riêng (dx,dy) + nhấp nháy fade ở 2 đầu để giấu reset */
const dust = [
  { top: "14%", left: "33%", s: 9,  d: 0.0, du: 9,  dx: 14,  dy: 22 },
  { top: "20%", left: "63%", s: 7,  d: 1.2, du: 11, dx: -18, dy: 16 },
  { top: "9%",  left: "22%", s: 6,  d: 2.1, du: 8,  dx: 10,  dy: -20 },
  { top: "31%", left: "13%", s: 8,  d: 0.6, du: 10, dx: -22, dy: -12 },
  { top: "41%", left: "72%", s: 10, d: 1.8, du: 12, dx: 20,  dy: 18 },
  { top: "53%", left: "24%", s: 6,  d: 2.6, du: 9,  dx: -14, dy: 24 },
  { top: "61%", left: "52%", s: 8,  d: 0.9, du: 11, dx: 24,  dy: -10 },
  { top: "47%", left: "85%", s: 6,  d: 1.5, du: 8,  dx: -20, dy: -18 },
  { top: "71%", left: "31%", s: 9,  d: 2.2, du: 10, dx: 12,  dy: 26 },
  { top: "67%", left: "67%", s: 7,  d: 0.3, du: 12, dx: -24, dy: 14 },
  { top: "82%", left: "18%", s: 6,  d: 1.1, du: 9,  dx: 18,  dy: -22 },
  { top: "85%", left: "80%", s: 8,  d: 1.9, du: 11, dx: -16, dy: 20 },
  { top: "25%", left: "47%", s: 7,  d: 2.8, du: 8,  dx: 22,  dy: 12 },
  { top: "38%", left: "42%", s: 8,  d: 1.4, du: 10, dx: -12, dy: -24 },
  { top: "76%", left: "50%", s: 6,  d: 3.1, du: 12, dx: 16,  dy: 24 },
];

const cards = [
  {
    icon: LayoutDashboard,
    titleEn: "Web & ERP Apps",
    titleVi: "Ứng dụng Web & ERP",
    descEn: "Full-stack web apps and ERP dashboards with React, Next.js and TypeScript.",
    descVi: "Ứng dụng web full-stack và dashboard ERP với React, Next.js và TypeScript.",
  },
  {
    icon: Factory,
    titleEn: "Factory Software",
    titleVi: "Phần mềm nhà máy",
    descEn: "C#/.NET desktop apps for measurement and automation, wired to PLCs and sensors.",
    descVi: "Ứng dụng desktop C#/.NET cho đo lường và tự động hóa, kết nối PLC và cảm biến.",
  },
  {
    icon: Eye,
    titleEn: "Computer Vision",
    titleVi: "Thị giác máy tính",
    descEn: "Python & OpenCV for object detection, measurement and image processing.",
    descVi: "Python & OpenCV cho nhận diện vật thể, đo lường và xử lý ảnh.",
  },
];

const MainFeature1 = () => {
  const { t } = useLang();
  return (
    <section id="domains" className="m-section feature1">
      {/* Nền vòm: wave chấm + glow đỏ + mask radial + sparkle sao.
          Fade-in khi cuộn tới (tái hiện appear-animation của Framer). */}
      <motion.div
        className="feature1__bg"
        aria-hidden="true"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 1, ease: "easeOut" }}
      >
        <div className="feature1__glow" />
        <img src={IMG.heroWave} alt="" className="feature1__wave" />
        <span className="feature1__line feature1__line--1" />
        <span className="feature1__line feature1__line--2" />
        <div className="feature1__mask" />
        <span className="feature1__star feature1__star--1"><Star color="rgb(253,204,210)" /></span>
        <span className="feature1__star feature1__star--2"><Star color="rgb(249,112,132)" /></span>
        <span className="feature1__star feature1__star--3"><Star color="rgb(254,240,241)" /></span>
      </motion.div>

      {/* Khối vòm (đúng cơ chế Nexus):
          domeGlow = quầng đỏ blur phía sau (tràn 2 mép cung)
          archwrap = gradient hồng-đỏ đặc = VIỀN CUNG SÁNG (padding 1px lộ viền)
          arch     = vòm đen bên trong, archFade = fade đáy về đen */}
      <div className="m-container">
        <div className="feature1__dome">
          <motion.div
            className="feature1__domeGlow"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 1.1, ease: "easeOut", delay: 0.15 }}
          />
          <div className="feature1__archwrap">
            <div className="feature1__arch">
              <div className="feature1__archFade" aria-hidden="true" />
              <div className="feature1__dust" aria-hidden="true">
                {dust.map((p, i) => (
                  <span
                    key={i}
                    className="feature1__dust-star"
                    style={{
                      top: p.top,
                      left: p.left,
                      width: p.s,
                      height: p.s,
                      animationDelay: `${p.d}s`,
                      animationDuration: `${p.du}s`,
                      "--dx": `${p.dx}px`,
                      "--dy": `${p.dy}px`,
                    }}
                  >
                    <Star color="rgba(255,255,255,0.92)" />
                  </span>
                ))}
              </div>
            <Reveal className="m-section-head">
              <span className="m-eyebrow-pill">
                <Layers />
                {t("What I do", "Tôi làm gì")}
              </span>
              <h2 className="m-h2">{t("Three domains I specialize in", "Ba lĩnh vực tôi chuyên sâu")}</h2>
              <p className="m-lead">
                {t(
                  "From enterprise web apps to factory-floor software and computer vision — I design and ship solutions end to end.",
                  "Từ ứng dụng web doanh nghiệp đến phần mềm nhà máy và thị giác máy tính — tôi thiết kế và triển khai giải pháp trọn gói."
                )}
              </p>
            </Reveal>

            <div className="feature1__grid">
              {cards.map((c, i) => (
                <Reveal className="feature1__card" key={c.titleEn} delay={i * 0.1}>
                  <span className="feature1__icon">
                    <c.icon size={20} />
                  </span>
                  <div>
                    <h4 className="feature1__title">{t(c.titleEn, c.titleVi)}</h4>
                    <p className="feature1__desc">{t(c.descEn, c.descVi)}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MainFeature1;
