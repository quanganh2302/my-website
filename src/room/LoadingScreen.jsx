import React from "react";

// Màn loading + cổng "Enter". Hiển thị tới khi user bấm vào (có/không tiếng).
// ready = model đã tải xong (bật nút). hidden = đã enter (fade out).
const LoadingScreen = ({ ready, hidden, onEnter }) => {
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

  return (
    <div className={`room-loading${hidden ? " is-hidden" : ""}`}>
      <button
        className={`room-loading-button${ready ? " is-ready" : ""}`}
        disabled={!ready}
        onClick={() => ready && onEnter(true)}
      >
        {ready ? "Enter!" : "Loading..."}
      </button>

      <button
        className="room-nosound-button"
        style={{ visibility: ready ? "visible" : "hidden" }}
        onClick={() => ready && onEnter(false)}
      >
        Enter without Sound :(
      </button>

      <p className="room-instructions">
        {isMobile
          ? "use one or two fingers to navigate!"
          : "use left/right click and mouse wheel to navigate!"}
      </p>
    </div>
  );
};

export default LoadingScreen;
