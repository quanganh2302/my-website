import React, { useEffect, useState } from "react";
import { Menu, X, Languages } from "lucide-react";
import { useLang } from "@/i18n/LanguageContext";
import "./MainNavBar.css";

/* Nav mặc định của trang chủ (/main). Các trang khác (vd /rubik) truyền
   navItems + brandHref riêng để tái dùng nguyên bộ chrome này.
   Mỗi item có {en, vi} để dịch nhãn theo ngôn ngữ. */
const HOME_NAV = [
  { en: "Home", vi: "Trang chủ", href: "#hero" },
  { en: "Domains", vi: "Lĩnh vực", href: "#domains" },
  { en: "Projects", vi: "Dự án", href: "#projects" },
  // { en: "Reviews", vi: "Đánh giá", href: "#testimonials" },
  { en: "Contact", vi: "Liên hệ", href: "#contact" },
];

// id để scroll-spy: lấy phần sau dấu "#"; link khác trang (vd "/#projects",
// "/") sẽ ra id không tồn tại trên trang hiện tại -> đơn giản là không active.
const idOf = (href) => (href.includes("#") ? href.split("#").pop() : href);

/* Logo swoosh lấy nguyên từ mẫu Nexus (viewBox 0 0 24) */
const Logo = () => (
  <svg
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M 7.761 3.304 C 8.579 1.304 11.417 1.319 12.213 3.329 L 9.982 4.213 L 3.594 19.829 L 13.542 13.197 L 9.982 4.213 L 12.213 3.329 L 15.617 11.917 L 19.817 9.467 C 21.685 8.378 23.928 10.121 23.334 12.2 L 21.084 20.075 C 20.463 22.249 17.455 22.437 16.568 20.358 L 14.478 15.457 L 4.925 21.826 C 2.956 23.138 0.477 21.11 1.373 18.92 Z M 16.534 14.16 L 18.776 19.416 L 21.026 11.54 Z"
      fill="currentColor"
    />
  </svg>
);

/* Nút đổi ngôn ngữ — kiểu ghost, đặt bên cạnh (chỗ Pallet Town cũ). */
const LangButton = ({ lang, onToggle }) => (
  <button
    type="button"
    className="m-btn m-btn--ghost mnav__lang"
    onClick={onToggle}
    aria-label={"Language: " + lang}
  >
    <Languages size={15} aria-hidden="true" />
    {lang}
  </button>
);

/* Pallet Town — pill primary có glow orbit (dùng cho cả desktop + mobile) */
const PalletBtn = () => (
  <a href="/pallettown" className="m-btn m-btn--primary">
    <span className="m-btn__fill" aria-hidden="true" />
    <span className="m-btn__glow" aria-hidden="true" />
    <span className="m-btn__stroke" aria-hidden="true" />
    <span className="m-btn__label">Pallet Town</span>
  </a>
);

const MainNavBar = ({ navItems = HOME_NAV, brandHref = "#hero" }) => {
  const sectionIds = navItems.map((i) => idOf(i.href));
  const [active, setActive] = useState(sectionIds[0]);
  const [open, setOpen] = useState(false);
  // Ngôn ngữ toàn cục — nút toggle nhãn hiển thị EN/VI.
  const { lang, toggle: toggleLang, t } = useLang();
  const langLabel = lang.toUpperCase();

  // Scroll-spy: đánh dấu section đang xem là "active"
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY + 120;
      let current = sectionIds[0];
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= y) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [navItems]);

  return (
    <nav className="mnav">
      <div className="mnav__container">
        {/* Brand + links */}
        <div className="mnav__left">
          <a
            href={brandHref}
            className="mnav__brand"
            onClick={() => setOpen(false)}
          >
            {/* <span className="mnav__logo">
              <Logo />
            </span> */}
            <span className="mnav__brandtext">Lucas Doan</span>
          </a>

          <div className="mnav__links">
            {navItems.map((it) => {
              const id = idOf(it.href);
              const isActive = active === id;
              return (
                <a
                  key={it.href}
                  href={it.href}
                  className={"mnav__link" + (isActive ? " is-active" : "")}
                >
                  <span className="mnav__link-blur" aria-hidden="true" />
                  <span className="mnav__link-border" aria-hidden="true" />
                  <span className="mnav__link-label">{t(it.en, it.vi)}</span>
                </a>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="mnav__actions">
          <LangButton lang={langLabel} onToggle={toggleLang} />
          <PalletBtn />
        </div>

        {/* Burger (mobile) */}
        <button
          className="mnav__burger"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Menu mobile */}
      <div className={"mnav__mobile" + (open ? " is-open" : "")}>
        {navItems.map((it) => {
          const id = idOf(it.href);
          return (
            <a
              key={it.href}
              href={it.href}
              className={
                "mnav__mobile-link" + (active === id ? " is-active" : "")
              }
              onClick={() => setOpen(false)}
            >
              {t(it.en, it.vi)}
            </a>
          );
        })}
        <div className="mnav__mobile-actions">
          <LangButton lang={langLabel} onToggle={toggleLang} />
          <PalletBtn />
        </div>
      </div>
    </nav>
  );
};

export default MainNavBar;
