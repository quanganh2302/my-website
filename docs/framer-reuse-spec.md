# Framer "Nexus AI" → Pokémon Portfolio — Spec tái dựng

> Nguồn: https://nexusai.framer.website (Framer AI template)
> Mục tiêu: tái dựng 3 nhóm animation "thú vị" bằng React 19 + Tailwind v4, KHÔNG copy code Framer.
> Trạng thái: **SPEC để duyệt** — chưa code vào portfolio.

Stack đích: React 19 + Vite + Tailwind v4 + R3F. Landing = `src/pages/Portfolio.jsx`
(Hero → AboutMe → Project → Skills → Contact → Thanks → Footer). Hiện **chưa có lib animation**.

---

## 0. Quyết định nền tảng cần chốt

| Hướng | Ưu | Nhược |
|---|---|---|
| **A. Thêm `motion` (framer-motion v11)** | Khớp spring 1:1, `whileInView` cho scroll-reveal ~5 dòng/section, đúng "chất" Framer | +1 dependency (~40kb gzip, tree-shakeable) |
| **B. Pure CSS + IntersectionObserver hook** | 0 dependency, nhẹ | Spring phải xấp xỉ bằng cubic-bezier, nhiều code tay hơn |

**Đề xuất:** A cho reveal + hero (khớp spring gốc), CSS cho marquee/carousel (không cần lib).
→ Cần bạn chốt A hay B.

---

## 1. Scroll / On-load Reveal  *(thông số GỐC trích từ `__framer__appearAnimationsContent`)*

### Config gốc (spring, framer-motion)
```
// Heading / text: chỉ fade
initial: { opacity: 0.001 }
animate: { opacity: 1, transition: { type:'spring', stiffness:400, damping:30, mass:1, delay:0 } }

// Hero title + CTA: fade + trượt lên 96px, có stagger
initial: { opacity: 0.001, y: 96 }
animate: { opacity: 1, y: 0, transition: { type:'spring', stiffness:350, damping:30, mass:1, delay:0.2 } } // CTA: delay 0.4
```
- `opacity:0.001` là quirk của Framer để ép tạo GPU layer — ta chỉ cần `0`.
- Stagger thực tế: các khối cách nhau `0.1s` (0.1 / 0.2 / 0.3 / 0.4).

### Tái dựng — Hướng A (`motion`)
```jsx
// src/components/motion/Reveal.jsx
import { motion } from 'motion/react';
const spring = { type:'spring', stiffness:400, damping:30, mass:1 };
export function Reveal({ children, y=24, delay=0, once=true }) {
  return (
    <motion.div
      initial={{ opacity:0, y }}
      whileInView={{ opacity:1, y:0 }}
      viewport={{ once, amount:0.3 }}
      transition={{ ...spring, delay }}
    >{children}</motion.div>
  );
}
```
- Hero title dùng `y={96}, stiffness:350`; body/section dùng `y={24}`.
- Stagger: bọc list bằng `staggerChildren: 0.1`.
- **Accessibility:** tôn trọng `prefers-reduced-motion` (Framer cũng check) → tắt transform, giữ opacity.

### Tái dựng — Hướng B (hook, 0 dep)
```js
// src/hooks/useScrollReveal.js  — IntersectionObserver, thêm class .is-visible
// CSS: .reveal{opacity:0;transform:translateY(24px);transition:opacity .6s, transform .6s cubic-bezier(.22,1,.36,1)}
//      .reveal.is-visible{opacity:1;transform:none}
```
- `cubic-bezier(.22,1,.36,1)` (easeOutBack nhẹ) ≈ spring(400/30) đủ giống.

### Áp vào section nào
Hero title/subtitle/CTA (stagger) · AboutMe · Project cards (stagger) · Skills · Contact · Thanks.

---

## 2. Logo Marquee → **"Gym Badges" chạy vô hạn**

### Cơ chế gốc
- Wrapper `overflow:hidden` (mask 2 bên) → track `display:flex; gap:56px` chứa 11 logo.
- **Không** CSS animation; Framer dịch `translateX` bằng JS rAF (loop vô hạn).

### Tái dựng (CSS thuần — gọn hơn bản gốc)
```jsx
// Nhân đôi danh sách để loop liền mạch, dịch -50%
<div className="marquee-mask">      {/* overflow:hidden */}
  <ul className="marquee-track">     {/* flex, gap, animation */}
    {[...badges, ...badges].map(...) }
  </ul>
</div>
```
```css
.marquee-track{ display:flex; gap:56px; width:max-content; animation:marquee 30s linear infinite; }
@keyframes marquee{ to{ transform:translateX(-50%);} }
.marquee-mask:hover .marquee-track{ animation-play-state:paused; }   /* pause on hover */
.marquee-mask{ -webkit-mask:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);} /* fade mép */
@media (prefers-reduced-motion:reduce){ .marquee-track{ animation:none; } }
```
### Pokémon mapping
- 11 logo công ty → **8 Gym Badges Kanto** (Boulder, Cascade, Thunder, Rainbow, Soul, Marsh, Volcano, Earth) hoặc logo tech skill của bạn.
- Caption "204+ Startups…" → **"Đã thu phục 151 Pokémon"** / "Trained across N regions".

---

## 3. Testimonial Carousel → **"Pokédex Reviews"**

### Cơ chế gốc
- 2 hàng, mỗi hàng `flex; gap:20px`, 5 card; cùng kiểu mask + translateX JS. Hàng trên/dưới chạy **ngược chiều**.

### Tái dựng
- Dùng lại `.marquee-track` nhưng:
  - Hàng 1: `animation:marquee 40s linear infinite;`
  - Hàng 2: `animation:marquee 40s linear infinite reverse;` (hoặc keyframe từ -50%→0)
- Card: avatar + `@handle` + quote (giữ layout gốc).

### Pokémon mapping
- Mỗi card = **1 "review" kiểu Pokédex**: sprite Pokémon + tên/loại + "nhận xét".
  Ví dụ: *Pikachu · Electric — "Fast solver, 10/10 sẽ hợp tác lại ⚡"*.
- Header "What people are saying" → **"Pokédex Entries"** / "Trainer Reviews".

---

## 4. (Bonus) Hero chat mockup động
- Bản gốc: cụm card UI nổi (sidebar + chat "Emily Brown" + Vision Chat) — animation chính là **on-load spring fade-up** (mục 1), một vài list có auto-scroll nhẹ.
- Pokémon hoá: đổi cụm card thành **"Trainer dashboard"** nổi (thẻ Pokémon team, thanh XP, chat với Professor Oak). Dùng cùng spring reveal + hover-tilt nhẹ (`rotateX/Y` theo chuột, ~6°).
- *Lưu ý:* phần này nặng nhất (dựng UI mockup mới) — nên làm **sau** khi 1–3 chạy ổn.

---

## 5. Thứ tự triển khai đề xuất
1. Chốt Hướng A/B (mục 0).
2. Nền tảng: `Reveal`/`useScrollReveal` + CSS marquee util.
3. Áp reveal cho toàn bộ section hiện có (rủi ro thấp, thấy hiệu quả ngay).
4. Marquee "Gym Badges" (component mới, chèn dưới Hero).
5. Carousel "Pokédex Reviews" (component mới).
6. (Bonus) Hero mockup động.

Mỗi bước: chạy `npm run dev`, verify bằng browser + đối chiếu.
```bash
npm run dev
```
