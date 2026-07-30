import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

/* i18n tối giản cho toàn site (EN/VI).
   - Mặc định EN, lưu lựa chọn vào localStorage.
   - API: { lang, setLang, toggle, t(en, vi), pick({en,vi}) }.
     t() dùng cho chuỗi inline ngay tại chỗ (co-located, khỏi file dictionary
     khổng lồ); pick() cho object {en, vi} khi dữ liệu là mảng/card. */
const LanguageContext = createContext(null);
const STORAGE_KEY = "site-lang";

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    if (typeof window === "undefined") return "en";
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "vi" || saved === "en" ? saved : "en";
  });

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => {
    const setLang = (l) => setLangState(l === "vi" ? "vi" : "en");
    const toggle = () => setLangState((l) => (l === "en" ? "vi" : "en"));
    const t = (en, vi) => (lang === "vi" ? vi : en);
    const pick = (obj) => (lang === "vi" ? obj.vi : obj.en);
    return { lang, setLang, toggle, t, pick };
  }, [lang]);

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used within <LanguageProvider>");
  return ctx;
}
