import React from "react";
import "../components/main/main-theme.css";
import "./Rubik.css";
import MainNavBar from "@/components/main/MainNavBar";
import MainFooter from "@/components/main/MainFooter";
import RubikStars from "@/components/rubik/RubikStars";
import RubikShowcase from "@/components/rubik/RubikShowcase";
import RubikSolver from "@/components/rubik/RubikSolver";
import { useLang } from "@/i18n/LanguageContext";

const SECTION_1 = "rubik-intro";
const SECTION_2 = "rubik-method";
const SECTION_3 = "solver";

// Nav cho trang Rubik: dùng lại chrome của /main, link về home + anchor
// section riêng của trang này (đủ 3 để scroll-spy hoạt động).
const RUBIK_NAV = [
  { en: "Home", vi: "Trang chủ", href: "/" },
  { en: "Projects", vi: "Dự án", href: "/#projects" },
  { en: "Pipeline", vi: "Quy trình", href: "#rubik-intro" },
  { en: "Method", vi: "Phương pháp", href: "#rubik-method" },
  { en: "Solver", vi: "Bộ giải", href: "#solver" },
];

// Nội dung bullet 2 section (song ngữ, chọn theo ngôn ngữ).
const PIPELINE_STEPS = {
  en: [
    "Camera capture — guided six-face scan in the browser.",
    "Computer vision — sticker/grid detection with OpenCV.js.",
    "Color classification — HSV sampling with per-scan calibration.",
    "Solver — a blindfold-method engine verified against real-cube physics.",
  ],
  vi: [
    "Chụp camera — quét 6 mặt có hướng dẫn ngay trên trình duyệt.",
    "Thị giác máy tính — nhận diện ô/lưới bằng OpenCV.js.",
    "Phân loại màu — lấy mẫu HSV với hiệu chỉnh theo từng lần quét.",
    "Bộ giải — engine phương pháp bịt mắt, kiểm chứng theo vật lý khối thật.",
  ],
};

const METHOD_STEPS = {
  en: [
    "Edges — the M2 method, cycling pieces through a fixed buffer.",
    "Corners — Old Pochmann swaps with setup moves.",
    "Orientation — dedicated flip and twist passes.",
    "Parity — center parity corrected so a real cube ends fully solved.",
  ],
  vi: [
    "Cạnh — phương pháp M2, luân chuyển mảnh qua một buffer cố định.",
    "Góc — hoán vị Old Pochmann kèm các nước setup.",
    "Định hướng — các lượt lật và xoay riêng.",
    "Parity — sửa parity tâm để khối thật kết thúc được giải hoàn toàn.",
  ],
};

// Restructured Rubik page: reuses the /main layout (MainNavBar + MainFooter,
// crimson theme via .main-scope) and tells a three-part story down the middle.
// A single scroll-driven 3D cube (RubikShowcase) lives in a fixed overlay and
// travels from the right column of the first section to the left column of the
// second, then bursts apart as the interactive solver scrolls into view.
const Rubik = () => {
  const { t, lang } = useLang();
  const pipelineSteps = lang === "vi" ? PIPELINE_STEPS.vi : PIPELINE_STEPS.en;
  const methodSteps = lang === "vi" ? METHOD_STEPS.vi : METHOD_STEPS.en;
  return (
    <div className="main-scope overflow-x-hidden">
      <MainNavBar navItems={RUBIK_NAV} brandHref="/" />

      {/* Sao rải ngẫu nhiên phủ toàn trang, sau nav để không đè menu. */}
      <RubikStars count={64} />

      {/* Scroll-driven decorative cube, fixed behind the content. */}
      <RubikShowcase section1Id={SECTION_1} section2Id={SECTION_2} section3Id={SECTION_3} />

      <main className="relative z-10">
        {/* Section 1 — text left, cube (in the fixed overlay) visually right. */}
        <section id={SECTION_1} className="min-h-[70vh] flex items-center px-4 py-20">
          <div className="container mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <p className="m-eyebrow">{t("The pipeline", "Quy trình")}</p>
              <h2 className="rubik-title">{t("From a real cube to solved", "Từ khối lập phương thật đến lời giải")}</h2>
              <p className="m-lead">
                {t(
                  "This project reads a real Rubik's cube straight from your camera and replays a full solution on a 3D model — no backend, everything runs in the browser. A guided six-face scan captures each side, computer vision locates the stickers, their colors are classified, and the assembled state is handed to the solver.",
                  "Dự án đọc một khối Rubik thật trực tiếp từ camera và phát lại lời giải đầy đủ trên mô hình 3D — không cần backend, mọi thứ chạy ngay trên trình duyệt. Quá trình quét 6 mặt có hướng dẫn ghi lại từng mặt, thị giác máy tính định vị các ô màu, phân loại màu, rồi trạng thái khối được đưa cho bộ giải."
                )}
              </p>
              <ul className="space-y-3">
                {pipelineSteps.map((item) => (
                  <li key={item} className="flex gap-3 text-muted-foreground">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            {/* Spacer column — the fixed showcase cube renders here visually. */}
            <div aria-hidden="true" className="hidden md:block" />
          </div>
        </section>

        {/* Section 2 — cube (in the fixed overlay) visually left, text right. */}
        <section id={SECTION_2} className="min-h-[70vh] flex items-center px-4 py-20">
          <div className="container mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            {/* Spacer column — the fixed showcase cube renders here visually. */}
            <div aria-hidden="true" className="hidden md:block order-2 md:order-1" />
            <div className="space-y-6 order-1 md:order-2">
              <p className="m-eyebrow">{t("The method", "Phương pháp")}</p>
              <h2 className="rubik-title">{t("How the cube gets solved", "Cách khối được giải")}</h2>
              <p className="m-lead">
                {t(
                  "Two solving methods are built in. Blindfold (M2/OP) cycles edges through a fixed buffer with M2 and swaps corners with Old Pochmann, tracked by a letter scheme; Beginner solves it layer by layer. Either way, parity is corrected so a real cube ends fully solved — and every sequence is verified against real-cube physics before it plays.",
                  "Có sẵn hai phương pháp giải. Bịt mắt (M2/OP) luân chuyển cạnh qua một buffer cố định bằng M2 và hoán vị góc bằng Old Pochmann, theo dõi bằng bảng chữ cái; còn Cơ bản thì giải theo từng tầng. Dù cách nào, parity đều được sửa để khối thật kết thúc được giải hoàn toàn — và mọi chuỗi nước đều được kiểm chứng theo vật lý khối thật trước khi phát."
                )}
              </p>
              <ul className="space-y-3">
                {methodSteps.map((item) => (
                  <li key={item} className="flex gap-3 text-muted-foreground">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Section 3 — the real interactive solver. */}
        <RubikSolver />
      </main>

      <MainFooter />
    </div>
  );
};

export default Rubik;
