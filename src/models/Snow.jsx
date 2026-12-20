import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

function createFlakeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.85)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}


const LAYERS = [
  { share: 0.5, z: [-30, -8], width: 70, size: 0.16, opacity: 0.55, sway: 0.2 },
  { share: 0.35, z: [-8, 2], width: 40, size: 0.13, opacity: 0.8, sway: 0.35 },
  { share: 0.15, z: [2, 6], width: 20, size: 0.1, opacity: 0.9, sway: 0.5 },
];

function SnowLayer({ count, z, width, size, opacity, sway, texture, top, bottom, speed, wind }) {
  const ref = useRef();

  const { positions, seeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3); // [sürət çarpanı, faza, tezlik]
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * width;
      positions[i * 3 + 1] = bottom + Math.random() * (top - bottom);
      positions[i * 3 + 2] = z[0] + Math.random() * (z[1] - z[0]);
      seeds[i * 3] = 0.7 + Math.random() * 0.6;
      seeds[i * 3 + 1] = Math.random() * Math.PI * 2;
      seeds[i * 3 + 2] = 0.4 + Math.random() * 0.8;
    }
    return { positions, seeds };
  }, [count, z, width, top, bottom]);

  useFrame(({ clock }, delta) => {
    if (!ref.current) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const pos = ref.current.geometry.attributes.position;
    const a = pos.array;
    const half = width / 2;

    for (let i = 0; i < count; i++) {
      const k = i * 3;
      let y = a[k + 1] - dt * speed * seeds[k];
      if (y < bottom) y = top;
      a[k + 1] = y;

      let x = a[k] + (Math.sin(t * seeds[k + 2] + seeds[k + 1]) * sway + wind) * dt;
      if (x > half) x -= width;
      if (x < -half) x += width;
      a[k] = x;
    }
    pos.needsUpdate = true;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={size}
        map={texture}
        color="#ffffff"
        transparent
        opacity={opacity}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

export function Snow({ count = 1800, top = 12, bottom = -5, speed = 0.8, wind = 0.25 }) {
  const texture = useMemo(() => createFlakeTexture(), []);
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <group>
      {LAYERS.map((layer, i) => (
        <SnowLayer
          key={i}
          {...layer}
          count={Math.round(count * layer.share)}
          texture={texture}
          top={top}
          bottom={bottom}
          speed={speed}
          wind={wind}
        />
      ))}
    </group>
  );
}