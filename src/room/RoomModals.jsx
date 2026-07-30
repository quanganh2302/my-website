import React from "react";

// Overlay + 3 modal (work/about/contact). Điều khiển bởi `active` (null nếu đóng).
// NỘI DUNG hiện đang là placeholder theo bản gốc — đây là chỗ bạn thay bằng
// thông tin của mình khi dựng phòng riêng.

const ExitButton = ({ onClose }) => (
  <button className="room-modal-exit" aria-label="Close" onClick={onClose}>
    <svg viewBox="0 0 98 96" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <rect
        width="115.92"
        height="17.889"
        rx="8.94448"
        transform="matrix(-0.696845 0.717222 0.717222 0.696845 83.1709 0)"
        fill="currentColor"
      />
      <rect
        width="115.92"
        height="17.889"
        rx="8.94448"
        transform="matrix(0.73406 0.679084 0.679084 -0.73406 0 13.1318)"
        fill="currentColor"
      />
    </svg>
  </button>
);

const WorkModal = ({ onClose }) => (
  <div className="room-modal">
    <ExitButton onClose={onClose} />
    <h1 className="room-modal-title">~ My Work ~</h1>

    <div className="room-project">
      <img className="room-modal-image" src="/images/community.webp" alt="" />
      <h2>Community Leader</h2>
      <p>
        Organized several events and outreach with local communities and business
        to help international students familiarize with Korean culture!
      </p>
      <p className="rp-skills">
        Skills: Leadership, Communication, Community Building, Teamwork
      </p>
    </div>

    <div className="room-project">
      <img className="room-modal-image" src="/images/computer.webp" alt="" />
      <h2>MeloMochi</h2>
      <p>
        An AI-powered compositional tool that helps students learn music theory
        through hands-on exploration — generating piano exercises that adapt to
        each student's skill level, built with TensorFlow, pretty_midi and React.
      </p>
      <p className="rp-skills">
        Skills: Music Generation, TensorFlow, Adaptive Learning, React, Generative ML
      </p>
    </div>

    <div className="room-project">
      <img className="room-modal-image" src="/images/piano.webp" alt="" />
      <h2>PianoScope</h2>
      <p>
        An AI-powered tool that analyzes recordings to detect nuances in timing,
        dynamics and pedaling, with an interactive visualization interface built
        in React.
      </p>
      <p className="rp-skills">
        Skills: Audio Processing, Signal Analysis, Machine Learning, TensorFlow, React
      </p>
    </div>
  </div>
);

const AboutModal = ({ onClose }) => (
  <div className="room-modal">
    <ExitButton onClose={onClose} />
    <h1 className="room-modal-title">~ About Me ~</h1>
    <img className="room-modal-image" src="/images/profile_pic.webp" alt="" />
    <h2>Engineer, musician, creative, &amp; gamer at heart 💜</h2>
    <p>
      안녕하세요! This is a placeholder about section carried over from the original
      room template. Replace it with your own story when you build your room.
    </p>
    <h2>What I'm Up To:</h2>
    <ul>
      <li>Volunteering and helping the community.</li>
      <li>Looking for interesting projects and internships.</li>
      <li>Studying, researching, and building side projects.</li>
    </ul>
    <h2>Credits &amp; Inspiration:</h2>
    <ul>
      <li>Music: Cosmic Star Candy by Daystar Project.</li>
      <li>Room concept inspired by Bruno Simon's and Rachel Wei's room portfolios.</li>
      <li>The piano in this room actually works — give it a try!</li>
    </ul>
  </div>
);

const ContactModal = ({ onClose }) => (
  <div className="room-modal">
    <ExitButton onClose={onClose} />
    <h1 className="room-modal-title">~ Say hello! ~</h1>
    <h2>If you like engineering, music, games, and food, let's connect!</h2>
    <div className="room-contact-links">
      <a href="mailto:someone@example.com" target="_blank" rel="noopener noreferrer" aria-label="Email">
        <svg viewBox="0 0 800 800" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M656.85 209.817C608.726 166.348 527.66 150 400 150C272.34 150 191.272 166.348 143.15 209.817M656.85 209.817C700.01 248.804 716.666 309.608 716.666 400C716.666 591.177 642.156 650 400 650C157.843 650 83.333 591.177 83.333 400C83.333 309.608 99.9903 248.804 143.15 209.817M656.85 209.817L447.14 419.527C421.103 445.56 378.893 445.56 352.86 419.527L143.15 209.817"
            stroke="currentColor"
            strokeWidth="66.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </a>
      <a href="https://github.com/andrewwoan/sooahkimsfolio" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
        <svg viewBox="0 0 800 800" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M700 400C700 565.687 565.687 700 400 700C234.315 700 100 565.687 100 400C100 234.315 234.315 100 400 100C565.687 100 700 234.315 700 400Z"
            stroke="currentColor"
            strokeWidth="66.6667"
          />
          <path
            d="M457.234 296.059C419.604 285.652 380.397 285.652 342.767 296.059C336.891 297.74 332.642 296.967 329.357 294.497C289.771 264.731 269.093 266.061 263.976 267.054C263.154 267.214 262.529 267.827 262.245 268.615C253.88 292.169 252.635 317.605 258.426 341.417C258.764 342.804 259.124 344.184 259.509 345.557C259.919 347.007 259.674 348.277 258.927 349.254C241.494 373.13 232.97 400.71 233.346 429.157C233.346 544.664 293.466 571.194 351.167 579.037C384.491 583.997 415.291 583.7 447.317 578.264C506.107 571.13 566.654 545.29 566.654 429.157C567.031 400.71 558.507 373.13 542.754 351.5C540.367 348.327 540.101 346.95 540.461 345.67C540.857 344.257 541.227 342.84 541.571 341.417C547.367 317.537 546.051 292.026 537.764 269.059C537.317 267.835 536.681 267.21 535.841 267.048C530.701 266.055 510.137 264.794 470.644 294.497C467.361 296.966 463.111 297.733 459.161 296.602C458.521 296.418 457.877 296.237 457.234 296.059Z"
            stroke="currentColor"
            strokeWidth="66.6667"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </a>
      <a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
        <svg viewBox="0 0 800 800" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M600 100C655.23 100 700 144.772 700 200V600C700 655.23 655.23 700 600 700H200C144.772 700 100 655.23 100 600V200C100 144.772 144.772 100 200 100H600ZM600 166.667H200C181.591 166.667 166.667 181.591 166.667 200V600C166.667 618.41 181.591 633.333 200 633.333H600C618.41 633.333 633.333 618.41 633.333 600V200C633.333 181.591 618.41 166.667 600 166.667ZM266.667 333.333C283.761 333.333 300 348.257 300 366.667V533.333C300 551.743 285.076 566.667 266.667 566.667C248.257 566.667 233.333 551.74 233.333 533.333V366.667C233.333 348.257 248.257 333.333 266.667 333.333ZM366.667 300C385.077 300 400 314.924 400 333.333V411.327C414.491 396.571 429.742 385.383 446.443 378.24C457.537 373.493 474.227 371.597 485.837 375.247C497.337 383.857 500 389.023 500 400V533.333C500 551.74 516.238 566.667 533.333 566.667C551.743 566.667 566.667 551.743 566.667 533.333V400C566.456 392.642 559.682 356.034 549.193 341.853C537.44 325.969 521.587 316.603 505.83 311.65C475.773 302.198 442.463 307.432 420.223 316.946C413.167 319.964 406.21 323.478 399.47 327.376C396.66 311.809 383.043 300 366.667 300ZM266.667 233.333C285.076 233.333 300 248.257 300 266.667C300 285.076 285.076 300 266.667 300C248.257 300 233.333 285.076 233.333 266.667C233.333 248.257 248.257 233.333 266.667 233.333Z"
            fill="currentColor"
          />
        </svg>
      </a>
    </div>
  </div>
);

const RoomModals = ({ active, onClose }) => {
  if (!active) return null;
  return (
    <>
      <div className="room-overlay" onClick={onClose} />
      {active === "work" && <WorkModal onClose={onClose} />}
      {active === "about" && <AboutModal onClose={onClose} />}
      {active === "contact" && <ContactModal onClose={onClose} />}
    </>
  );
};

export default RoomModals;
