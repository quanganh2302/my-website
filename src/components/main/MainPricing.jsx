import React, { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { Rocket, Check, Play, ChevronLeft, ChevronRight } from "lucide-react";
import Reveal from "./Reveal";
import { useLang } from "@/i18n/LanguageContext";
import "./MainPricing.css";

/* Domain → nhãn + màu accent (đỏ / cam / teal) */
const DOMAIN = {
  web: { label: "Web & ERP", labelVi: "Web & ERP", accent: "223, 29, 72" },
  factory: { label: "Factory Software", labelVi: "Phần mềm nhà máy", accent: "255, 92, 0" },
  vision: { label: "Computer Vision", labelVi: "Thị giác máy tính", accent: "20, 183, 166" },
};

/* 10 dự án — demo:null nghĩa là chưa gắn link (bổ sung sau) */
const projects = [
  {
    domain: "factory",
    name: "Point Data Acquisition & Processing",
    nameVi: "Thu thập & xử lý dữ liệu điểm",
    image: "/projects/PSA.gif",
    demo: null,
    features: ["High-speed point capture", "ML-based outlier removal", "Data smoothing & gap filling", "Real-time preview"],
    featuresVi: ["Thu điểm tốc độ cao", "Loại nhiễu bằng ML", "Làm mượt & lấp khoảng trống dữ liệu", "Xem trước thời gian thực"],
  },
  {
    domain: "factory",
    name: "Point Data Acquisition & Stitching",
    nameVi: "Thu thập & ghép dữ liệu điểm",
    image: "/projects/PointScanner.gif",
    demo: "https://www.youtube.com/watch?v=tpXjvLFscr4",
    features: ["Real-time point capture", "Large-dataset stitching", "PLC integration", "High-speed data handling"],
    featuresVi: ["Thu điểm thời gian thực", "Ghép tập dữ liệu lớn", "Tích hợp PLC", "Xử lý dữ liệu tốc độ cao"],
  },
  {
    domain: "factory",
    name: "Flying Spot Scanning",
    nameVi: "Quét điểm bay (Flying Spot)",
    image: "/projects/FSS.gif",
    demo: "https://www.youtube.com/watch?v=bVY6WFHX_78",
    features: ["Continuous surface scanning", "Full surface dataset build", "PLC-driven control", "Efficient high-speed handling"],
    featuresVi: ["Quét bề mặt liên tục", "Dựng tập dữ liệu toàn bề mặt", "Điều khiển qua PLC", "Xử lý tốc độ cao hiệu quả"],
  },
  {
    domain: "factory",
    name: "Leak Test Application",
    nameVi: "Ứng dụng kiểm tra rò rỉ",
    image: "/projects/leak_test.png",
    demo: null,
    features: ["Automated leak detection", "Industrial communication", "SQL data storage", "Live monitoring"],
    featuresVi: ["Phát hiện rò rỉ tự động", "Giao tiếp công nghiệp", "Lưu dữ liệu SQL", "Giám sát trực tiếp"],
  },
  {
    domain: "web",
    name: "3D Portfolio Website",
    nameVi: "Website Portfolio 3D",
    image: "/projects/pallettown.png",
    demo: "/pallettown",
    features: ["Interactive 3D scene", "Real-time model control", "Three.js rendering", "Blender assets"],
    featuresVi: ["Cảnh 3D tương tác", "Điều khiển model thời gian thực", "Kết xuất Three.js", "Tài nguyên từ Blender"],
  },
  {
    domain: "web",
    name: "Education Center Manager",
    nameVi: "Quản lý trung tâm giáo dục",
    image: "/projects/ClassManager.png",
    demo: null,
    features: ["Role-based access", "Real-time dashboard", "Student & revenue tracking", "Secure authentication"],
    featuresVi: ["Phân quyền theo vai trò", "Dashboard thời gian thực", "Theo dõi học viên & doanh thu", "Xác thực bảo mật"],
  },
  {
    domain: "vision",
    name: "Repeat Point Measurement",
    nameVi: "Đo lặp điểm",
    image: "/projects/Ruler.gif",
    demo: null,
    features: ["Object detection", "Repeatability measurement", "High-precision vision", "OpenCV pipeline"],
    featuresVi: ["Nhận diện vật thể", "Đo độ lặp lại", "Thị giác độ chính xác cao", "Pipeline OpenCV"],
  },
  {
    domain: "web",
    name: "E-commerce Platform",
    nameVi: "Nền tảng thương mại điện tử",
    image: "/projects/WondersShop.gif",
    demo: null,
    features: ["User authentication", "Product database", "Full-stack storefront", "Responsive UI"],
    featuresVi: ["Xác thực người dùng", "Cơ sở dữ liệu sản phẩm", "Gian hàng full-stack", "Giao diện responsive"],
  },
  {
    domain: "web",
    name: "TSA Website Clone",
    nameVi: "Bản sao website TSA",
    image: "/projects/tsa_clone.gif",
    demo: "https://tsa-test.vercel.app/dang-nhap",
    features: ["Full assessment flow", "User accounts", "Firebase backend", "Responsive UI"],
    featuresVi: ["Luồng đánh giá đầy đủ", "Tài khoản người dùng", "Backend Firebase", "Giao diện responsive"],
  },
  {
    domain: "factory",
    name: "Control Motor App",
    nameVi: "Ứng dụng điều khiển động cơ",
    image: "/projects/controlaxes.png",
    demo: "https://www.youtube.com/watch?v=3qMprX11c4k",
    features: ["Multi-axis motor control", "Optical sensor integration", "PLC communication", "Automated positioning"],
    featuresVi: ["Điều khiển động cơ đa trục", "Tích hợp cảm biến quang", "Giao tiếp PLC", "Định vị tự động"],
  },
];

const ProjectCard = ({ p }) => {
  const { t, lang } = useLang();
  const d = DOMAIN[p.domain];
  const features = lang === "vi" ? p.featuresVi : p.features;
  return (
    <div className="m-surface pricing__card" style={{ "--p-accent": d.accent }}>
      {/* Domain + tên dự án (thay plan name + giá) */}
      <div className="pricing__head">
        <span className="pricing__domain">{t(d.label, d.labelVi)}</span>
        <h3 className="pricing__title">{t(p.name, p.nameVi)}</h3>
      </div>

      {/* Ảnh preview + nút Demo (thay Special Plan + table + CTA) */}
      <div className="pricing__content">
        <div className="pricing__preview">
          <img src={p.image} alt={p.name} loading="lazy" />
        </div>
        {p.demo ? (
          <a
            href={p.demo}
            target="_blank"
            rel="noopener noreferrer"
            className="m-btn m-btn--accent pricing__cta"
          >
            <Play size={14} fill="currentColor" /> {t("View Demo", "Xem demo")}
          </a>
        ) : (
          <span className="m-btn m-btn--primary pricing__cta pricing__cta--wip" aria-disabled="true">
            <span className="m-btn__fill" aria-hidden="true" />
            <span className="m-btn__stroke" aria-hidden="true" />
            <span className="m-btn__label">{t("View Demo", "Xem demo")}</span>
          </span>
        )}
      </div>

      {/* Chức năng (thay Included) */}
      <div className="pricing__features">
        <span className="pricing__feat-title">{t("Features", "Tính năng")}</span>
        <div className="m-divider" />
        {features.map((f) => (
          <div className="pricing__feat" key={f}>
            <Check size={16} className="pricing__check" /> {f}
          </div>
        ))}
      </div>
    </div>
  );
};

const MainPricing = () => {
  const { t } = useLang();
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, align: "center", skipSnaps: false },
    [Autoplay({ delay: 6000, stopOnInteraction: false, stopOnMouseEnter: true })]
  );
  const [selected, setSelected] = useState(0);

  const scrollTo = useCallback((i) => emblaApi && emblaApi.scrollTo(i), [emblaApi]);
  const scrollPrev = useCallback(() => emblaApi && emblaApi.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi && emblaApi.scrollNext(), [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelected(emblaApi.selectedScrollSnap());
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => emblaApi.off("select", onSelect);
  }, [emblaApi]);

  return (
    <section id="projects" className="m-section pricing">
      <div className="m-section-glow" />
      <div className="m-container">
        <Reveal className="m-section-head">
          <span className="m-eyebrow-pill">
            <Rocket />
            {t("My Work", "Dự án của tôi")}
          </span>
          <h2 className="m-h2">{t("Featured Projects", "Dự án nổi bật")}</h2>
        </Reveal>
      </div>

      {/* Carousel full-width */}
      <div className="pcar">
        <div className="pcar__viewport" ref={emblaRef}>
          <div className="pcar__container">
            {projects.map((p, i) => (
              <div
                className={"pcar__slide" + (i === selected ? " is-active" : "")}
                key={p.name}
              >
                <ProjectCard p={p} />
              </div>
            ))}
          </div>
        </div>

        <button className="pcar__arrow pcar__arrow--prev" onClick={scrollPrev} aria-label="Previous project">
          <ChevronLeft size={20} />
        </button>
        <button className="pcar__arrow pcar__arrow--next" onClick={scrollNext} aria-label="Next project">
          <ChevronRight size={20} />
        </button>

        <div className="pcar__dots">
          {projects.map((p, i) => (
            <button
              key={p.name}
              className={"pcar__dot" + (i === selected ? " is-active" : "")}
              onClick={() => scrollTo(i)}
              aria-label={"Go to project " + (i + 1)}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default MainPricing;
