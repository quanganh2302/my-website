import React, { useEffect, useRef, useState } from "react";
import { initRoom } from "@/room/roomExperience.js";
import LoadingScreen from "@/room/LoadingScreen.jsx";
import RoomToggles from "@/room/RoomToggles.jsx";
import RoomModals from "@/room/RoomModals.jsx";
import "@/room/room.css";

// Trang /room — mount scene imperative (Sooah's Room) vào 1 div, theo đúng
// pattern của /pallettown (initX(container) -> dispose). UI (loading, toggle,
// modal) là React, điều khiển scene qua api trả về từ initRoom.
const Room = () => {
  const mountRef = useRef(null);
  const apiRef = useRef(null);

  const [ready, setReady] = useState(false); // model tải xong
  const [entered, setEntered] = useState(false); // user đã bấm Enter
  const [activeModal, setActiveModal] = useState(null);
  const [isNight, setIsNight] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (!mountRef.current) return;

    const api = initRoom(mountRef.current, {
      onLoaded: () => setReady(true),
      onOpenModal: (type) => setActiveModal(type),
    });
    apiRef.current = api;

    return () => {
      api.dispose();
      apiRef.current = null;
    };
  }, []);

  const handleEnter = (withSound) => {
    apiRef.current?.enter(withSound);
    setIsMuted(!withSound);
    setEntered(true);
  };

  const handleCloseModal = () => {
    apiRef.current?.closeModal();
    apiRef.current?.playClick();
    setActiveModal(null);
  };

  const handleToggleTheme = () => {
    const night = apiRef.current?.toggleTheme();
    setIsNight(!!night);
  };

  const handleToggleMute = () => {
    const muted = apiRef.current?.toggleMute();
    setIsMuted(!!muted);
  };

  return (
    <div className={`room-experience${isNight ? " is-night" : ""}`}>
      <div ref={mountRef} className="room-canvas-mount" />

      {entered && (
        <RoomToggles
          isNight={isNight}
          isMuted={isMuted}
          onToggleTheme={handleToggleTheme}
          onToggleMute={handleToggleMute}
        />
      )}

      <RoomModals active={activeModal} onClose={handleCloseModal} />

      {!entered && (
        <LoadingScreen ready={ready} hidden={entered} onEnter={handleEnter} />
      )}
    </div>
  );
};

export default Room;
