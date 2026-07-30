import React from "react";
import { useLang } from "@/i18n/LanguageContext";
import "./MainFooter.css";

// Các cột link + icon social tạm ẩn — chỉ hiện dòng copyright.
// import { Twitter, Globe, Facebook } from "lucide-react";
// const columns = [ ... ];

const MainFooter = () => {
  const { t } = useLang();
  return (
    <footer className="footer">
      <div className="m-container">
        {/* <div className="footer__grid">
          <div className="footer__brandcol">
            <a href="#hero" className="footer__brand">
              <span className="footer__mark" />
              Nexus AI
            </a>
            <p className="footer__tagline">
              Get exclusive content and become a part of the Nexus AI community
            </p>
          </div>

          {columns.map((col) => (
            <div className="footer__col" key={col.title}>
              <span className="footer__col-title">{col.title}</span>
              <ul className="footer__links">
                {col.links.map((l) => (
                  <li key={l}>
                    <a href="#" className="footer__link">{l}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div> */}

        <div className="footer__bottom">
          <span className="footer__copy">{t("© 2026 LucasDoan. All rights reserved.", "© 2026 LucasDoan. Bản quyền được bảo lưu.")}</span>
          {/* <div className="footer__social">
            {[Twitter, Globe, Facebook].map((Icon, i) => (
              <a href="#" className="footer__social-btn" key={i} aria-label="social">
                <Icon size={16} />
              </a>
            ))}
          </div> */}
        </div>
      </div>
    </footer>
  );
};

export default MainFooter;
