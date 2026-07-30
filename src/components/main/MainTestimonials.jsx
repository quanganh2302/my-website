import React from "react";
import { Users, Twitter } from "lucide-react";
import Reveal from "./Reveal";
import { AVATARS } from "./assets";
import "./MainTestimonials.css";

const rowA = [
  { name: "Alex Designs", handle: "@alexDesigns", text: "Nexus AI transformed my design workflow! Instant content suggestions and real-time collaboration make it a game-changer." },
  { name: "Code Master", handle: "@codemaster", text: "Nexus AI's efficiency in generating code snippets is unmatched. Seamless integration, time-saving." },
  { name: "Creative Mind", handle: "@creativemind", text: "Nexus AI unleashes creativity on a new level. Dynamic content generation in Figma? Yes, please!" },
  { name: "Tech Enthusiast", handle: "@techenthusiast", text: "Optimized response times of Nexus AI are a game-changer. Quick iterations and tailored solutions make it." },
  { name: "Marketing Pro", handle: "@marketingpro", text: "Nexus AI elevates our marketing strategy. Instantly generate compelling copy to enhance campaigns." },
];

const rowB = [
  { name: "WebDev Guru", handle: "@webdevguru", text: "Incorporating Nexus AI into our web development process has streamlined collaboration." },
  { name: "Olivia Reynolds", handle: "@oliviareynolds", text: "Nexus AI brings a touch of magic to UX design. Real-time design suggestions and on-the-go creativity." },
  { name: "Ava Turner", handle: "@avaturner", text: "For startups, time is crucial. Nexus AI's speed and efficiency have proven invaluable, allowing rapid iteration." },
  { name: "Mia Foster", handle: "@miafoster", text: "Nexus AI understands content creation. A partner that crafts engaging copy, making my content strategy smarter." },
  { name: "Lucas Carter", handle: "@lucascarter", text: "Nexus AI is an AI enthusiast's dream. Programmable deployment and zero-trust approach." },
];

const Card = ({ t }) => (
  <div className="tm__card">
    <div className="tm__head">
      <img className="tm__avatar" src={AVATARS[t.name]} alt="" loading="lazy" />
      <div className="tm__meta">
        <span className="tm__name">{t.name}</span>
        <span className="tm__handle">{t.handle}</span>
      </div>
      <span className="tm__x"><Twitter size={16} /></span>
    </div>
    <p className="tm__text">{t.text}</p>
  </div>
);

const Row = ({ items, reverse }) => {
  const track = [...items, ...items];
  return (
    <div className="tm__mask">
      <div className={"tm__track" + (reverse ? " tm__track--reverse" : "")}>
        {track.map((t, i) => <Card t={t} key={i} />)}
      </div>
    </div>
  );
};

const MainTestimonials = () => {
  return (
    <section id="testimonials" className="m-section testimonials">
      <div className="m-container">
        <Reveal className="m-section-head">
          <span className="m-eyebrow-pill">
            <Users />
            Our Customers
          </span>
          <h2 className="m-h2">What people are saying</h2>
        </Reveal>
      </div>
      <div className="testimonials__rows">
        <Row items={rowA} />
        <Row items={rowB} reverse />
      </div>
    </section>
  );
};

export default MainTestimonials;
