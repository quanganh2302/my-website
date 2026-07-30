import React from "react";
import { LayoutDashboard, ShieldCheck, Activity, BarChart3, Check } from "lucide-react";
import Reveal from "./Reveal";
import { IMG } from "./assets";
import { useLang } from "@/i18n/LanguageContext";
import "./MainFeature2.css";

/* ---- Hàng 1 · Web & ERP: 4 năng lực (tái dùng grid 4 icon) ---- */
const caps = [
  { icon: LayoutDashboard, label: ["Business", "dashboards"] },
  { icon: ShieldCheck, label: ["Roles &", "access"] },
  { icon: Activity, label: ["Real-time", "data"] },
  { icon: BarChart3, label: ["Reports &", "analytics"] },
];
const CapabilityMock = () => (
  <div className="f2__mock f2__mock--plain">
    <div className="f2__tabs">
      {caps.map((c) => (
        <div className="f2__tab" key={c.label[0]}>
          <span className="f2__tab-icon">
            <c.icon size={16} />
          </span>
          <span className="f2__tab-label">
            {c.label[0]}
            <br />
            {c.label[1]}
          </span>
        </div>
      ))}
    </div>
  </div>
);

/* ---- Hàng 2 · Factory Software: giữ ảnh, nút = Demo ---- */
const ImageMock = () => (
  <div className="f2__mock f2__mock--plain">
    <span className="f2__badge">Live preview</span>
    <div className="f2__images">
      <img className="f2__img" src={IMG.feature2A} alt="" loading="lazy" />
      <img className="f2__img" src={IMG.feature2B} alt="" loading="lazy" />
    </div>
    <div className="f2__input">
      <span className="f2__input-ph">Automation suite</span>
      <a className="m-btn m-btn--primary f2__gen">
        <span className="m-btn__fill" aria-hidden="true" />
        <span className="m-btn__glow" aria-hidden="true" />
        <span className="m-btn__stroke" aria-hidden="true" />
        <span className="m-btn__label">Demo</span>
      </a>
    </div>
  </div>
);

/* ---- Hàng 3 · Computer Vision: bảng thông số model vừa train xong ---- */
const metrics = {
  head: ["Class", "Precision", "Recall", "mAP@50"],
  rows: [
    ["Scratch", "0.98", "0.96", "0.97"],
    ["Dent", "0.95", "0.92", "0.94"],
    ["Crack", "0.97", "0.95", "0.96"],
  ],
};
const MetricsMock = () => (
  <div className="f2__mock f2__mock--plain">
    <div className="f2__table">
      <div className="f2__thead">
        {metrics.head.map((h) => (
          <span key={h}>{h}</span>
        ))}
      </div>
      {metrics.rows.map((r) => (
        <div className="f2__trow" key={r[0]}>
          {r.map((c, i) => (
            <span
              key={i}
              className={i === 0 ? "f2__tcell f2__tcell--head" : "f2__tcell"}
            >
              {c}
            </span>
          ))}
        </div>
      ))}
    </div>
    <div className="f2__metricbar">
      <Check size={15} />
      <span>
        all classes · mAP@50 <b>0.96</b> · 100 epochs
      </span>
    </div>
  </div>
);

const rows = [
  {
    reverse: false,
    mock: <CapabilityMock />,
    eyebrow: { en: "Web & ERP", vi: "Web & ERP" },
    title: {
      en: "Web systems that run your business",
      vi: "Hệ thống web vận hành cả doanh nghiệp",
    },
    desc: {
      en: "Management platforms that bring your whole operation into one place — track inventory, staff, customers and revenue, with the right access for each role.",
      vi: "Nền tảng quản lý gom toàn bộ vận hành về một nơi — theo dõi kho, nhân sự, khách hàng và doanh thu, với phân quyền phù hợp cho từng vai trò.",
    },
  },
  {
    reverse: true,
    mock: <ImageMock />,
    eyebrow: { en: "Factory Software", vi: "Phần mềm nhà máy" },
    title: {
      en: "Software that automates your factory",
      vi: "Phần mềm tự động hóa nhà máy",
    },
    desc: {
      en: "Desktop solutions that automate the production line — machine control, live data and real-time monitoring — so operations run faster, more reliably and with less manual work.",
      vi: "Giải pháp desktop tự động hóa dây chuyền — điều khiển máy, dữ liệu trực tiếp và giám sát thời gian thực — giúp vận hành nhanh hơn, ổn định hơn và bớt thao tác thủ công.",
    },
  },
  {
    reverse: false,
    mock: <MetricsMock />,
    eyebrow: { en: "Computer Vision", vi: "Thị giác máy tính" },
    title: {
      en: "Systems that see and inspect",
      vi: "Hệ thống nhìn và kiểm tra",
    },
    desc: {
      en: "AI vision that checks products automatically — spotting defects, measuring dimensions and reading codes — catching what the eye misses, at production speed.",
      vi: "Thị giác AI kiểm tra sản phẩm tự động — phát hiện lỗi, đo kích thước và đọc mã — bắt được những gì mắt thường bỏ sót, ở tốc độ sản xuất.",
    },
  },
];

const MainFeature2 = () => {
  const { pick } = useLang();
  return (
    <section id="domain-details" className="m-section feature2">
      <div className="m-container feature2__wrap">
        {rows.map((row, i) => (
          <div
            className={"feature2__row" + (row.reverse ? " feature2__row--reverse" : "")}
            key={i}
          >
            <Reveal className="feature2__media" x={row.reverse ? 40 : -40} y={0}>
              <div className="feature2__glow" />
              {row.mock}
            </Reveal>
            <Reveal className="feature2__text" x={row.reverse ? -40 : 40} y={0} delay={0.1}>
              <span className="m-eyebrow">{pick(row.eyebrow)}</span>
              <h3 className="feature2__title">{pick(row.title)}</h3>
              <p className="m-lead">{pick(row.desc)}</p>
            </Reveal>
          </div>
        ))}
      </div>
    </section>
  );
};

export default MainFeature2;
