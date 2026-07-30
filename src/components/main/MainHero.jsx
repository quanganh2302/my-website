import React from "react";
import { Sparkles, FileText, Plus, FolderOpen, FolderUp, ArrowUp, ChevronRight } from "lucide-react";
import Reveal from "./Reveal";
import { IMG } from "./assets";
import { useLang } from "@/i18n/LanguageContext";
import resumePDF from "@/assets/resume/Doan_Quang_Anh_Developer.pdf";
import "./MainHero.css";

const MainHero = () => {
  const { t } = useLang();
  return (
    <section id="hero" className="hero">
      {/* Nền hero: wave gốc → glow đỏ → mask radial làm tối (khớp Framer) */}
      <div className="hero__bg" aria-hidden="true">
        <img src={IMG.heroWave} alt="" className="hero__wave" />
        <div className="hero__glow hero__glow--1" />
        <div className="hero__glow hero__glow--2" />
        <div className="hero__mask" />
      </div>

      <div className="m-container hero__inner">
        <Reveal className="hero__header" delay={0.05}>
          <span className="m-eyebrow-pill">
            <Sparkles />
            {t("Welcome to my portfolio", "Chào mừng đến với portfolio của tôi")}
          </span>
          <h1 className="m-h1 hero__title">
            {t("Hi, I'm ", "Xin chào, tôi là ")}
            <span className="hero__accent">Lucas Doan</span>
          </h1>
          <p className="m-lead hero__desc">
            {t(
              "My name is Doan Quang Anh, I'm Vietnamese, currently living and working in Hanoi. For every challenge, I focus on understanding the core requirements, then choosing the most suitable technologies to deliver an effective solution.",
              "Tôi tên là Đoàn Quang Anh, người Việt Nam, hiện sống và làm việc tại Hà Nội. Với mỗi bài toán, tôi tập trung hiểu đúng yêu cầu cốt lõi, rồi chọn công nghệ phù hợp nhất để đưa ra giải pháp hiệu quả."
            )}
          </p>
        </Reveal>

        <Reveal className="hero__cta" delay={0.15}>
          <a href="#projects" className="m-btn m-btn--outline">
            <span className="m-btn__fill" />
            <span className="m-btn__stroke" />
            <span className="m-btn__label">{t("View My Work", "Xem dự án")}</span>
          </a>
          <a
            href={resumePDF}
            target="_blank"
            rel="noopener noreferrer"
            className="m-btn m-btn--ghost hero__ghost"
          >
            <FileText size={16} />
            {t("My Resume", "CV của tôi")}
          </a>
        </Reveal>

        {/* Mockup "dev dashboard" */}
        <Reveal className="hero__mockup-wrap" delay={0.25} y={96}>
          <div className="hero__browser">
            <div className="hero__topbar">
              <span className="hero__dot" />
              <span className="hero__dot" />
              <span className="hero__dot" />
            </div>
            <div className="hero__browser-body">
              <aside className="hero__sidebar">
                <div className="hero__brand">
                  <span className="hero__brand-mark" />
                  Nexus AI
                </div>
                <div className="hero__side-divider" />
                <button className="hero__side-btn hero__side-btn--primary">
                  <Plus size={14} /> New chat
                </button>
                <button className="hero__side-btn">
                  <FolderOpen size={14} /> Chat with Document
                </button>
                <div className="hero__side-spacer" />
                <div className="hero__side-user">
                  <span className="hero__avatar" />
                  Emily Brown
                </div>
                <button className="hero__side-btn hero__side-btn--upgrade">
                  <Sparkles size={14} /> Upgrade to Pro
                </button>
              </aside>

              <div className="hero__main">
                <div className="hero__panel">
                  <div className="hero__panel-title">Chat with Document</div>
                  <div className="hero__upload">
                    <span className="hero__upload-icon"><FolderUp size={18} /></span>
                    <span className="hero__upload-btn">Upload file</span>
                    <span className="hero__upload-hint">or Drop PDF / Doc here</span>
                  </div>
                </div>

                <div className="hero__create">
                  <div className="hero__panel-title">Create with AI</div>
                  <div className="hero__create-cards">
                    <div className="hero__ccard">
                      <div className="hero__ccard-copy">Create<br />New Presentation</div>
                      <span className="hero__ccard-btn">Try it now <ChevronRight size={11} /></span>
                      <div className="hero__ccard-art hero__ccard-art--slide">
                        <span /><span /><span />
                      </div>
                    </div>
                    <div className="hero__ccard">
                      <div className="hero__ccard-copy">Start<br />Vision Chat</div>
                      <span className="hero__ccard-btn">Upload file <ChevronRight size={11} /></span>
                      <div className="hero__ccard-art hero__ccard-art--chat">
                        <span className="hero__ccard-avatar" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="hero__input">
                  <span className="hero__input-ph">Send a message</span>
                  <span className="hero__input-send">
                    <ArrowUp size={16} />
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2 card float gốc 2 bên */}
          <img
            src={IMG.floatLeft}
            alt=""
            aria-hidden="true"
            className="hero__float hero__float--left"
          />
          <img
            src={IMG.floatRight}
            alt=""
            aria-hidden="true"
            className="hero__float hero__float--right"
          />
        </Reveal>
      </div>
    </section>
  );
};

export default MainHero;
