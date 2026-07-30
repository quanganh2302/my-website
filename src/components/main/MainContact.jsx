import React, { useState } from "react";
import { Mail, Phone, MapPin, Send } from "lucide-react";
import emailjs from "emailjs-com";
import { useToast } from "@/hooks/use-toast";
import { useLang } from "@/i18n/LanguageContext";
import Reveal from "./Reveal";
import "./MainContact.css";

const info = [
  { icon: Mail, en: "Email", vi: "Email", value: "anh.doanquang98@gmail.com", href: "mailto:anh.doanquang98@gmail.com" },
  { icon: Phone, en: "Phone", vi: "Điện thoại", value: "+84 968 965 109", href: "tel:+84968965109" },
  { icon: MapPin, en: "Location", vi: "Địa điểm", value: "Ha Dong, Hanoi, Vietnam", valueVi: "Hà Đông, Hà Nội, Việt Nam", href: null },
];

const MainContact = () => {
  const { t } = useLang();
  const { toast } = useToast();
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  const handleSubmit = (e) => {
    e.preventDefault();
    setSending(true);
    emailjs
      .sendForm(SERVICE_ID, TEMPLATE_ID, e.target, PUBLIC_KEY)
      .then(() => {
        toast({
          title: t("Message sent!", "Đã gửi tin nhắn!"),
          description: t(
            "Thank you for your message. I'll get back to you soon.",
            "Cảm ơn bạn đã liên hệ. Tôi sẽ phản hồi sớm nhất."
          ),
        });
        setForm({ name: "", email: "", message: "" });
      })
      .catch(() =>
        toast({
          title: t("Oops!", "Rất tiếc!"),
          description: t(
            "Something went wrong. Please try again.",
            "Đã có lỗi xảy ra. Vui lòng thử lại."
          ),
        })
      )
      .finally(() => setSending(false));
  };

  return (
    <section id="contact" className="m-section contact">
      <div className="m-section-glow" />
      <div className="m-container">
        {/* Header canh giữa */}
        <Reveal className="m-section-head">
          <h2 className="m-h2">{t("Get In Touch", "Liên hệ với tôi")}</h2>
          <p className="m-lead">
            {t(
              "Have a project or an idea? Let's build something great together.",
              "Có dự án hoặc ý tưởng? Cùng nhau tạo nên điều tuyệt vời nhé."
            )}
          </p>
        </Reveal>

        <div className="contact__body">
          {/* Trái: thông tin liên hệ */}
          <Reveal className="contact__info" x={-30} y={0}>
            {info.map((it) => (
              <div className="contact__info-item" key={it.en}>
                <span className="contact__info-icon">
                  <it.icon size={18} />
                </span>
                <div className="contact__info-text">
                  <span className="contact__info-label">{t(it.en, it.vi)}</span>
                  {it.href ? (
                    <a href={it.href} className="contact__info-value">{it.value}</a>
                  ) : (
                    <span className="contact__info-value">{t(it.value, it.valueVi || it.value)}</span>
                  )}
                </div>
              </div>
            ))}
          </Reveal>

          {/* Phải: form */}
          <Reveal className="contact__form-wrap" delay={0.1} x={30} y={0}>
          <form className="contact__form" onSubmit={handleSubmit}>
            <label className="contact__field">
              <span>{t("Your Name", "Họ và tên")}</span>
              <input
                type="text"
                name="name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t("Doan Quang Anh...", "Đoàn Quang Anh...")}
              />
            </label>
            <label className="contact__field">
              <span>{t("Your Email", "Email của bạn")}</span>
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="anh.doanquang98@gmail.com"
              />
            </label>
            <label className="contact__field">
              <span>{t("Your Message", "Nội dung")}</span>
              <textarea
                name="message"
                required
                rows={5}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder={t("Hello, I'd like to talk about...", "Xin chào, tôi muốn trao đổi về...")}
              />
            </label>
            <button
              type="submit"
              className="m-btn m-btn--accent contact__submit"
              disabled={sending}
            >
              {sending ? t("Sending...", "Đang gửi...") : t("Send Message", "Gửi tin nhắn")} <Send size={16} />
            </button>
          </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

export default MainContact;
