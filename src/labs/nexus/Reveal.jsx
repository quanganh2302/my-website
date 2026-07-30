import React from "react";
import { motion } from "motion/react";

/* Spring GỐC trích từ Framer (__framer__appearAnimationsContent):
   text  : spring(stiffness 400, damping 30, mass 1)
   hero  : y:96 -> 0, spring(stiffness 350, damping 30, mass 1), stagger delay 0.2/0.4
   Tôn trọng prefers-reduced-motion (Framer cũng check). */

const springText = { type: "spring", stiffness: 400, damping: 30, mass: 1 };
const springHero = { type: "spring", stiffness: 350, damping: 30, mass: 1 };

export function Reveal({
  children,
  y = 24,
  delay = 0,
  once = true,
  hero = false,
  as = "div",
  className = "",
  ...rest
}) {
  const MotionTag = motion[as] || motion.div;
  return (
    <MotionTag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount: 0.25 }}
      transition={{ ...(hero ? springHero : springText), delay }}
      {...rest}
    >
      {children}
    </MotionTag>
  );
}

/* Container tạo hiệu ứng stagger cho danh sách con.
   Dùng kèm <RevealItem/>. */
export function RevealGroup({ children, stagger = 0.1, delay = 0, className = "", once = true }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once, amount: 0.2 }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: stagger, delayChildren: delay } },
      }}
    >
      {children}
    </motion.div>
  );
}

export function RevealItem({ children, y = 24, className = "", hero = false, ...rest }) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y },
        show: { opacity: 1, y: 0, transition: hero ? springHero : springText },
      }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
