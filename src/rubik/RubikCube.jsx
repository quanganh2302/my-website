import React, { forwardRef, useEffect, useImperativeHandle } from "react";
import { useRubikCube } from "./useRubikCube";

const RubikCube = forwardRef(({ onAnimatingChange, onReady, ...props }, ref) => {
  const { scene, applyMove, isAnimating, isReady, resetToSolved, setToFacelets } = useRubikCube();

  useImperativeHandle(
    ref,
    () => ({ applyMove, resetToSolved, setToFacelets }),
    [applyMove, resetToSolved, setToFacelets]
  );

  useEffect(() => {
    onAnimatingChange?.(isAnimating);
  }, [isAnimating, onAnimatingChange]);

  useEffect(() => {
    if (isReady) onReady?.();
  }, [isReady, onReady]);

  return <primitive object={scene} {...props} />;
});

export default RubikCube;
