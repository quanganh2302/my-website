# AGENTS.md — root-portfolio

Quy ước codebase của project này. Đọc file này trước khi thêm route/component mới để giữ đồng bộ UI với phần đã có.

## Stack

- React 19 + Vite 7, `@vitejs/plugin-react`
- Routing: `react-router-dom` v7 (`BrowserRouter`/`Routes`/`Route`, khai báo hết trong `src/App.jsx`)
- Styling: Tailwind CSS v4 qua `@tailwindcss/vite` (không có `tailwind.config.js` — theme khai báo bằng CSS trong `src/index.css` qua `@theme` và `@layer base`)
- 3D: `@react-three/fiber` + `@react-three/drei` + `@react-spring/three` (xem mục "3D" bên dưới — có 2 kiểu dùng khác nhau trong repo)
- UI primitives: Radix UI (`@radix-ui/react-toast`) + component tự viết theo phong cách shadcn trong `src/components/ui/`
- Icons: `lucide-react`
- Lint: ESLint flat config (`eslint.config.js`), rule riêng: biến không dùng chỉ lỗi nếu không viết hoa đầu (`varsIgnorePattern: '^[A-Z_]'`)

## Path alias

`@/` → `src/` (khai báo ở `vite.config.js`). Luôn import bằng `@/...` cho file trong `src`, không dùng relative path dài (`../../..`).

## Cấu trúc thư mục

```
src/
  pages/        route-level component (About, Contact, Home, Portfolio, Project, NotFound) + index.js re-export
  components/   component dùng lại được, PascalCase.jsx, 1 component/file, export default
  components/ui/  primitive theo phong cách shadcn (toast, toaster...), thường bọc quanh Radix
  models/       component r3f auto-generate từ gltfjsx (từ file .glb), KHÔNG tự sửa tay phần geometry/material
  three/        code Three.js thuần (imperative, không qua r3f) cho scene "Pallet Town"
  hooks/        custom hook, kebab-case file (`use-toast.js`), named export
  lib/          helper thuần JS, hiện có `utils.js` (hàm `cn`)
  assets/       ảnh, icon, model 3d, resume — chia theo loại con
```

`src/pages/index.js` re-export tất cả page để import gọn ở `App.jsx`: `import { Home, About, Contact, Project } from "./pages/index.js"`.

## Routing

Khai báo route tập trung ở `src/App.jsx`. Route `*` (NotFound) phải luôn đặt trước route cụ thể khác nếu thêm route mới ở giữa danh sách (xem thứ tự hiện tại — hơi bất thường nhưng đang hoạt động, đừng đổi thứ tự these route cũ khi thêm route mới, chỉ append).

Khi thêm 1 trang mới:
1. Tạo file `src/pages/TenTrang.jsx`, function component, export default.
2. Thêm re-export vào `src/pages/index.js`.
3. Thêm `<Route path="/duong-dan" element={<TenTrang />} />` vào `App.jsx`.

## Component convention

- Function component, khai báo `const TenComponent = () => { ... }`, `export default TenComponent` ở cuối file (không export inline).
- Luôn `import React from "react"` ở đầu file dù dùng React 19 (giữ đồng nhất với code cũ).
- Props destructure trực tiếp trong tham số: `({ className }) => {...}`.
- State cục bộ dùng `useState`/`useEffect` thuần, chưa dùng state management ngoài (Redux/Zustand...) — nếu cần state phức tạp cho feature mới, ưu tiên Context hoặc state cục bộ trước khi thêm lib mới.

## Styling

- Class Tailwind viết trực tiếp trong JSX. Khi class có điều kiện/động, dùng helper `cn()` từ `@/lib/utils` (wrap `clsx` + `tailwind-merge`), **không** nối chuỗi template literal thủ công (trừ vài chỗ code cũ còn sót, không theo mẫu đó).
- Theme token định nghĩa ở `src/index.css`:
  - Màu: CSS custom property dạng HSL riêng từng phần (`--background`, `--primary`, `--accent`, `--border`...) khai báo trong `:root` và `.dark`, rồi map sang Tailwind qua `@theme { --color-x: hsl(var(--x)) }`. Dùng class Tailwind chuẩn (`bg-background`, `text-primary`, `border-border`...), **không** hardcode mã màu trong component trừ khi thật sự là màu one-off (icon theme toggle hiện đang hardcode `text-[rgb(255,222,172)]`, chấp nhận được cho case đặc biệt).
  - Dark mode: toggle bằng class `.dark` trên `document.documentElement`, lưu lựa chọn ở `localStorage.getItem("theme")`. Xem `ThemeToggle.jsx` làm mẫu.
  - Utility tự định nghĩa qua `@utility` trong `index.css`: `container`, `text-glow`, `card-hover`, `gradient-border`, `cosmic-button`, `star`, `meteor`, `bg-card`. Ưu tiên dùng lại các utility này thay vì tạo utility trùng chức năng.
- Animation khai báo trong `@theme` bằng `--animate-*` + `@keyframes` tương ứng (`float`, `pulse-subtle`, `fade-in` + các delay variant, `meteor`).

## 3D — có 2 pattern khác nhau, chọn đúng pattern theo tình huống

1. **Declarative (react-three-fiber)** — dùng cho `models/PalletTown.jsx` (auto-generate bởi `gltfjsx` từ `.glb`) và các Canvas nền trang trí (`StartBackground.jsx`, `Loader.jsx`). Đây là pattern nên theo cho **component 3D mới, tương tác qua React state** (props, hooks, animation qua `@react-spring/three`'s `<a.group>`/`a.mesh` với `useSpring`).
2. **Imperative (Three.js thuần)** — toàn bộ `src/three/*.js` (`app.js`, `loop.js`, `physics.js`, `characterControls.js`...), mount thủ công vào 1 `<div ref>` trong `pages/Home.jsx` (route `/pallettown`) qua `initThree(container)` trả về hàm `dispose`. Đây là scene nhân vật đi lại town, phức tạp hơn, tách khỏi vòng đời React.

> Ghi chú riêng cho nhánh Rubik: phần 3D cũ (pattern 2) được đánh giá là chưa tốt và **sẽ được làm lại theo pattern 1 (react-three-fiber thuần, procedural — không load model .glb ngoài)**. Xem `docs/rubik/PLAN.md`.

## Asset

- Ảnh project dùng trong `ProjectSection.jsx` đặt ở `public/projects/`, tham chiếu bằng đường dẫn tuyệt đối `/projects/ten-file.ext` (không import qua `src/assets`).
- Model `.glb` import trực tiếp qua ES import (`import portfolio from "../assets/3d/portfolio.glb"`) — cần khai báo `assetsInclude: ["**/*.glb"]` trong `vite.config.js` (đã có sẵn).

## Env

File `.env` tồn tại (dùng cho `emailjs-com` ở `ContactSection.jsx` khả năng cao) — không đọc/in nội dung file này ra, không commit thêm secret mới vào code.
