import React from "react";
import { motion } from "motion/react";

/* Hiệu ứng "xuất hiện khi scroll tới" — tái tạo appear-animation của Framer
   (opacity 0 + dịch lên, spring stiffness 350 / damping 30). */
export default function Reveal({
  children,
  as = "div",
  delay = 0,
  y = 60,
  x = 0,
  className,
  style,
}) {
  const MotionTag = motion[as] || motion.div;
  return (
    <MotionTag
      className={className}
      style={style}
      initial={{ opacity: 0, y, x }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ type: "spring", stiffness: 350, damping: 30, delay }}
    >
      {children}
    </MotionTag>
  );
}
