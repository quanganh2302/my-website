import React, { useMemo } from "react";

/* Sparkle sao 4 cánh — path gốc Nexus (giống Feature1). */
const Star4 = ({ color }) => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M 12 0 C 12.234 6.528 17.472 11.766 24 12 C 17.472 12.234 12.234 17.472 12 24 C 11.766 17.472 6.528 12.234 0 12 C 6.528 11.766 11.766 6.528 12 0 Z"
      fill={color}
    />
  </svg>
);

// Bảng màu sao: dải hồng/crimson của theme + vài sao trắng cho tương phản.
const COLORS = [
  "rgb(253,204,210)",
  "rgb(249,112,132)",
  "rgb(254,240,241)",
  "rgba(255,255,255,0.85)",
  "rgb(255,72,109)",
];

const rand = (min, max) => Math.random() * (max - min) + min;

/* Lớp sao rải NGẪU NHIÊN trên toàn bộ trang (fill khoảng nền trống của /rubik).
   Là layer absolute phủ hết .main-scope, nằm dưới content (main z-10) nên
   không đè chữ; mỗi sao trôi theo (--dx,--dy) + nhấp nháy như dust của Feature1.
   Vị trí random được chốt 1 lần qua useMemo để không nhảy mỗi lần re-render. */
export default function RubikStars({ count = 60 }) {
  const stars = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        top: rand(0, 100),
        left: rand(0, 100),
        size: rand(5, 16),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        delay: -rand(0, 6),
        dur: rand(5, 11),
        dx: Math.round(rand(-26, 26)),
        dy: Math.round(rand(-26, 26)),
      })),
    [count]
  );

  return (
    <div className="rubik-stars" aria-hidden="true">
      {stars.map((s, i) => (
        <span
          key={i}
          className="rubik-star"
          style={{
            top: s.top + "%",
            left: s.left + "%",
            width: s.size + "px",
            height: s.size + "px",
            "--dx": s.dx + "px",
            "--dy": s.dy + "px",
            animationDelay: s.delay + "s",
            animationDuration: s.dur + "s",
          }}
        >
          <Star4 color={s.color} />
        </span>
      ))}
    </div>
  );
}
