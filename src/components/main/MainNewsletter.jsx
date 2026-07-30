import React from "react";
import Reveal from "./Reveal";
import "./MainNewsletter.css";

const MainNewsletter = () => {
  return (
    <section id="newsletter" className="m-section newsletter">
      <div className="newsletter__glow" />
      <div className="m-container">
        <Reveal className="newsletter__card">
          <h4 className="newsletter__title">Join our newsletter</h4>
          <p className="newsletter__desc">
            Get exclusive content and become a part of the Nexus AI community
          </p>
          <form className="newsletter__form" onSubmit={(e) => e.preventDefault()}>
            <input
              type="email"
              className="newsletter__input"
              placeholder="Email address"
              aria-label="Email address"
            />
            <button type="submit" className="newsletter__submit">Subscribe</button>
          </form>
        </Reveal>
      </div>
    </section>
  );
};

export default MainNewsletter;
