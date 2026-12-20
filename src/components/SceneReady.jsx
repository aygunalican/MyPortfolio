import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";


export function SceneReady({ frames = 4 }) {
  const count = useRef(0);
  const sent = useRef(false);

  useFrame(() => {
    if (sent.current) return;
    count.current += 1;
    if (count.current >= frames) {
      sent.current = true;
      window.__sceneReady = true;
      window.dispatchEvent(new Event("scene:ready"));
    }
  });


  useEffect(
    () => () => {
      window.__sceneReady = false;
    },
    []
  );

  return null;
}