import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Billboard, Html, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import ScrollModal from "../components/ScrollModal";
import throneModel from "../assets/3d/throne.glb";
import queenImg from "../assets/images/daenerys.png";
import "../assets/css/about.css";
import { SceneReady } from "../components/SceneReady";

const ROOM_SIZE = 22;
const ROOM_ROTATION = [0, 0, 0];
const EYE_HEIGHT = 1.6;
const WALK_SPEED = 3;
const BOUNDS = { minX: -3, maxX: 3, minZ: -3, maxZ: 6 };
const FOV_IDLE = 62;
const FOV_NEAR = 50;
const YAW_LIMIT = 1.2;
const PITCH_MIN = -0.35;
const PITCH_MAX = 0.45;
const VIEW_IDLE = { pos: [0, 1.6, 6], yaw: 0, pitch: 0.04 };
const VIEW_NEAR = { pos: [0.1, 1.6, -1.7], yaw: 0, pitch: 0.08 };
const QUEEN_START = [0.15, 1.0, -5.1];
const QUEEN_HEIGHT = 1.65;
const SCROLL_START = [0.75, 0.9, 0.05];
const SPOT_POSITION = [0, 7, -2];
const NUDGE = true;
const STEP = 0.1;
const BIG_STEP = 0.5;

function useCutout(src) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = frame.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        const redness = r - Math.max(g, b);
        const a = 1 - THREE.MathUtils.smoothstep(redness, 90, 160);
        if (a < 1) {
          d[i + 3] = d[i + 3] * a;
          d[i] = Math.max(g, b);
        }
      }
      ctx.putImageData(frame, 0, 0);

      let minX = canvas.width;
      let minY = canvas.height;
      let maxX = 0;
      let maxY = 0;
      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          if (d[(y * canvas.width + x) * 4 + 3] > 40) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX <= minX || maxY <= minY) {
        minX = 0;
        minY = 0;
        maxX = canvas.width - 1;
        maxY = canvas.height - 1;
      }

      const cw = maxX - minX + 1;
      const ch = maxY - minY + 1;
      const out = document.createElement("canvas");
      out.width = cw;
      out.height = ch;
      out.getContext("2d").drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch);

      if (!cancelled) {
        setResult({ url: out.toDataURL("image/png"), aspect: cw / ch });
      }
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  return result;
}

function makeGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,190,100,0.7)");
  g.addColorStop(0.4, "rgba(255,140,50,0.25)");
  g.addColorStop(1, "rgba(255,110,30,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function makeParchmentTexture() {
  const w = 256;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, "#a8803f");
  base.addColorStop(0.5, "#d2ad6a");
  base.addColorStop(1, "#9a7236");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = Math.random() * 2;
    ctx.fillStyle = `rgba(${60 + Math.random() * 40},${35 + Math.random() * 25},10,${0.05 + Math.random() * 0.14})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 9; i++) {
    const y = 14 + i * 27 + Math.random() * 6;
    ctx.strokeStyle = "rgba(45,24,6,0.45)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    let x = 18;
    ctx.moveTo(x, y);
    while (x < w - 24) {
      x += 6 + Math.random() * 14;
      ctx.lineTo(x, y + (Math.random() - 0.5) * 2.2);
    }
    ctx.stroke();
  }

  const edge = ctx.createLinearGradient(0, 0, w, 0);
  edge.addColorStop(0, "rgba(40,18,4,0.7)");
  edge.addColorStop(0.08, "rgba(40,18,4,0)");
  edge.addColorStop(0.92, "rgba(40,18,4,0)");
  edge.addColorStop(1, "rgba(40,18,4,0.7)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);

  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

function makeSpiralTexture() {
  const s = 128;
  const canvas = document.createElement("canvas");
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#c29a58";
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = "rgba(50,26,8,0.85)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 2 * 5; a += 0.1) {
    const r = 3 + a * 2.3;
    const x = s / 2 + Math.cos(a) * r;
    const y = s / 2 + Math.sin(a) * r;
    if (a === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Room() {
  const { scene } = useGLTF(throneModel);
  const room = useMemo(() => scene.clone(true), [scene]);

  const { scale, offset } = useMemo(() => {
    room.position.set(0, 0, 0);
    room.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(room);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    return {
      scale: ROOM_SIZE / Math.max(size.x, size.y, size.z),
      offset: new THREE.Vector3(-center.x, -box.min.y, -center.z),
    };
  }, [room]);

  return (
    <group rotation={ROOM_ROTATION} scale={scale}>
      <primitive object={room} position={offset} />
    </group>
  );
}

function Spot({ queenRef }) {
  const lightRef = useRef();
  const target = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    const p = queenRef.current;
    target.position.set(p[0], p[1] + 1, p[2]);
    if (!lightRef.current) return;
    const t = clock.elapsedTime;
    lightRef.current.intensity = 520 + Math.sin(t * 7) * 30 + Math.sin(t * 13) * 18 + Math.random() * 12;
  });

  return (
    <>
      <primitive object={target} />
      <spotLight
        ref={lightRef}
        position={SPOT_POSITION}
        target={target}
        angle={0.5}
        penumbra={1}
        intensity={520}
        distance={0}
        decay={2}
        color="#ffd9a0"
      />
    </>
  );
}

function Rig({ paused, zoomed }) {
  const { camera, gl } = useThree();
  const keys = useRef({});
  const look = useRef({ yaw: VIEW_IDLE.yaw, pitch: VIEW_IDLE.pitch });
  const drag = useRef(null);
  const pausedRef = useRef(paused);
  const fovTarget = useRef(FOV_IDLE);
  const bobPhase = useRef(0);
  const bobAmount = useRef(0);
  const fly = useRef(null);
  const ready = useRef(false);
  const lamp = useRef();
  const saved = useRef({ pos: new THREE.Vector3(), yaw: 0, pitch: 0 });
  const prevZoomed = useRef(false);
  const vel = useMemo(() => new THREE.Vector3(), []);
  const wish = useMemo(() => new THREE.Vector3(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    camera.rotation.order = "YXZ";
  }, [camera]);

  useEffect(() => {
    pausedRef.current = paused;
    if (paused) drag.current = null;
  }, [paused]);

  useEffect(() => {
    const el = gl.domElement;
    const down = (e) => {
      if (pausedRef.current || e.button !== 0) return;
      drag.current = { x: e.clientX, y: e.clientY };
    };
    const move = (e) => {
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
      if (fly.current) return;
      look.current.yaw = THREE.MathUtils.clamp(look.current.yaw + dx * 0.004, -YAW_LIMIT, YAW_LIMIT);
      look.current.pitch = THREE.MathUtils.clamp(look.current.pitch + dy * 0.004, PITCH_MIN, PITCH_MAX);
    };
    const up = () => {
      drag.current = null;
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [gl]);

  useEffect(() => {
    const down = (e) => {
      const k = e.key.toLowerCase();
      keys.current[k] = true;
      if (k === "c") {
        const p = camera.position;
        console.log("VIEW:", {
          pos: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)],
          yaw: +look.current.yaw.toFixed(2),
          pitch: +look.current.pitch.toFixed(2),
        });
      }
    };
    const up = (e) => (keys.current[e.key.toLowerCase()] = false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [camera]);

  useEffect(() => {
    if (zoomed === prevZoomed.current) return;
    prevZoomed.current = zoomed;

    if (zoomed) {
      saved.current.pos.copy(camera.position);
      saved.current.yaw = look.current.yaw;
      saved.current.pitch = look.current.pitch;
      fly.current = {
        pos: new THREE.Vector3(...VIEW_NEAR.pos),
        yaw: VIEW_NEAR.yaw,
        pitch: VIEW_NEAR.pitch,
      };
      fovTarget.current = FOV_NEAR;
    } else {
      fly.current = {
        pos: saved.current.pos.clone(),
        yaw: saved.current.yaw,
        pitch: saved.current.pitch,
      };
      fovTarget.current = FOV_IDLE;
    }
    vel.set(0, 0, 0);
  }, [zoomed, camera, vel]);

  useFrame((_, delta) => {
    camera.fov = THREE.MathUtils.damp(camera.fov, fovTarget.current, 4, delta);
    camera.updateProjectionMatrix();

    const L = look.current;

    if (!ready.current) {
      camera.position.set(...VIEW_IDLE.pos);
      L.yaw = VIEW_IDLE.yaw;
      L.pitch = VIEW_IDLE.pitch;
      camera.rotation.set(L.pitch, L.yaw, 0);
      ready.current = true;
    }

    if (lamp.current) lamp.current.position.copy(camera.position);

    if (fly.current) {
      const f = fly.current;
      const lambda = 2.6;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, f.pos.x, lambda, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, f.pos.y, lambda, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, f.pos.z, lambda, delta);
      L.yaw = THREE.MathUtils.damp(L.yaw, f.yaw, lambda, delta);
      L.pitch = THREE.MathUtils.damp(L.pitch, f.pitch, lambda, delta);
      camera.rotation.set(L.pitch, L.yaw, 0);

      if (
        camera.position.distanceTo(f.pos) < 0.03 &&
        Math.abs(L.yaw - f.yaw) < 0.01 &&
        Math.abs(L.pitch - f.pitch) < 0.01
      ) {
        camera.position.copy(f.pos);
        L.yaw = f.yaw;
        L.pitch = f.pitch;
        fly.current = null;
      }
      return;
    }

    if (!zoomed) {
      const k = keys.current;
      const f = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0);
      const r = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0);

      dir.set(-Math.sin(L.yaw), 0, -Math.cos(L.yaw));
      right.set(Math.cos(L.yaw), 0, -Math.sin(L.yaw));

      wish.set(0, 0, 0);
      if (!pausedRef.current) {
        wish.addScaledVector(dir, f).addScaledVector(right, r);
        if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(WALK_SPEED);
      }

      const smooth = 1 - Math.exp(-8 * delta);
      vel.lerp(wish, smooth);

      const speed = vel.length();
      camera.position.x += vel.x * delta;
      camera.position.z += vel.z * delta;

      bobAmount.current = THREE.MathUtils.damp(bobAmount.current, speed > 0.1 ? 1 : 0, 8, delta);
      bobPhase.current += delta * speed * 3;
      camera.position.y = EYE_HEIGHT + Math.sin(bobPhase.current) * 0.04 * bobAmount.current;
    }

    camera.position.x = THREE.MathUtils.clamp(camera.position.x, BOUNDS.minX, BOUNDS.maxX);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, BOUNDS.minZ, BOUNDS.maxZ);
    camera.rotation.set(L.pitch, L.yaw, 0);
  });

  return <pointLight ref={lamp} color="#ffe2b8" intensity={6} distance={14} decay={2} />;
}

function Queen({ pos }) {
  const cut = useCutout(queenImg);

  const texture = useMemo(() => {
    if (!cut) return null;
    const t = new THREE.TextureLoader().load(cut.url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [cut]);

  const shadowTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,0.9)");
    g.addColorStop(0.5, "rgba(0,0,0,0.45)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
  }, []);

  if (!texture) return null;

  const h = QUEEN_HEIGHT;
  const w = h * cut.aspect;

  return (
    <group position={pos}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[w * 1.3, w * 0.6]} />
        <meshBasicMaterial map={shadowTexture} transparent depthWrite={false} opacity={0.8} />
      </mesh>
      <mesh position={[0, h / 2, 0]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial
          map={texture}
          transparent
          alphaTest={0.35}
          side={THREE.DoubleSide}
          roughness={1}
          metalness={0}
        />
      </mesh>
    </group>
  );
}

function ClosedScroll({ queenRef, offsetRef, onOpen }) {
  const ref = useRef();
  const lightRef = useRef();
  const glow = useMemo(() => makeGlowTexture(), []);
  const parchment = useMemo(() => {
    const t = makeParchmentTexture();
    t.repeat.set(2, 1);
    return t;
  }, []);
  const spiral = useMemo(() => makeSpiralTexture(), []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    const p = queenRef.current;
    const o = offsetRef.current;
    ref.current.position.set(
      p[0] + o[0],
      p[1] + o[1] + Math.sin(t * 1.4) * 0.02,
      p[2] + o[2]
    );
    ref.current.rotation.y = Math.sin(t * 0.7) * 0.3;
    if (lightRef.current) lightRef.current.intensity = 0.5 + Math.sin(t * 3) * 0.12;
  });

  return (
    <group
      ref={ref}
      onClick={(e) => {
        e.stopPropagation();
        onOpen();
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <group rotation={[0, 0, 0.32]} scale={0.9}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, 0.5, 32, 1, true]} />
          <meshStandardMaterial map={parchment} roughness={1} metalness={0} side={THREE.DoubleSide} />
        </mesh>

        <mesh position={[0.25, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.04, 32]} />
          <meshStandardMaterial map={spiral} roughness={1} />
        </mesh>
        <mesh position={[-0.25, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <circleGeometry args={[0.04, 32]} />
          <meshStandardMaterial map={spiral} roughness={1} />
        </mesh>

        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.009, 0.009, 0.64, 12]} />
          <meshStandardMaterial color="#2e180c" roughness={0.75} />
        </mesh>

        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.32, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} position={[-s * 0.012, 0, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.012, 16]} />
              <meshStandardMaterial color="#b08a46" roughness={0.45} metalness={0.7} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.019, 16, 16]} />
              <meshStandardMaterial color="#c9a257" roughness={0.4} metalness={0.8} />
            </mesh>
          </group>
        ))}

        {[-0.12, 0.12].map((x) => (
          <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.043, 0.0055, 8, 32]} />
            <meshStandardMaterial color="#5a1612" roughness={0.85} />
          </mesh>
        ))}

        <group position={[0, 0, 0.044]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.022, 0.01, 24]} />
            <meshStandardMaterial color="#7a1a14" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0, 0.006]}>
            <torusGeometry args={[0.014, 0.0025, 8, 20]} />
            <meshStandardMaterial color="#5a100c" roughness={0.6} />
          </mesh>
          <mesh position={[-0.008, -0.03, -0.002]} rotation={[0, 0, 0.15]}>
            <boxGeometry args={[0.008, 0.05, 0.002]} />
            <meshStandardMaterial color="#5a1612" roughness={0.9} />
          </mesh>
          <mesh position={[0.008, -0.034, -0.002]} rotation={[0, 0, -0.12]}>
            <boxGeometry args={[0.008, 0.058, 0.002]} />
            <meshStandardMaterial color="#5a1612" roughness={0.9} />
          </mesh>
        </group>
      </group>

      <Billboard>
        <mesh>
          <planeGeometry args={[0.55, 0.55]} />
          <meshBasicMaterial
            map={glow}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            opacity={0.14}
          />
        </mesh>
      </Billboard>

      <Html center position={[0, 0.17, 0]} zIndexRange={[4, 0]} style={{ pointerEvents: "none" }}>
        <span className="scroll-label">Click to read</span>
      </Html>

      <pointLight ref={lightRef} color="#ffb870" intensity={0.5} distance={1.2} decay={2} />

      <mesh>
        <sphereGeometry args={[0.3, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

const About = () => {
  const [open, setOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [queenPos, setQueenPos] = useState(QUEEN_START);
  const queenRef = useRef(QUEEN_START);
  const scrollRef = useRef(SCROLL_START);
  const openTimer = useRef();

  useEffect(() => {
    queenRef.current = queenPos;
  }, [queenPos]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !open) setZoomed(false);
      if (!NUDGE || open) return;

      const k = e.key.toLowerCase();
      const st = e.shiftKey ? BIG_STEP : STEP;
      const q = { i: [0, 0, -st], k: [0, 0, st], j: [-st, 0, 0], l: [st, 0, 0], u: [0, st, 0], o: [0, -st, 0] };
      const s = { t: [0, 0, -st], g: [0, 0, st], f: [-st, 0, 0], h: [st, 0, 0], r: [0, st, 0], y: [0, -st, 0] };

      if (q[k]) {
        const p = queenRef.current;
        const n = p.map((v, idx) => +(v + q[k][idx]).toFixed(2));
        queenRef.current = n;
        setQueenPos(n);
        console.log("QUEEN_POS:", n);
      } else if (s[k]) {
        const p = scrollRef.current;
        const n = p.map((v, idx) => +(v + s[k][idx]).toFixed(2));
        scrollRef.current = n;
        console.log("SCROLL_OFFSET:", n);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(openTimer.current);
      document.body.style.cursor = "";
    };
  }, [open]);

  const requestOpen = () => {
    clearTimeout(openTimer.current);
    openTimer.current = setTimeout(() => setOpen(true), 250);
  };

  const handleDoubleClick = () => {
    clearTimeout(openTimer.current);
    if (open) return;
    setZoomed((z) => !z);
  };

  return (
    <section className="about-page" onDoubleClick={handleDoubleClick}>
      <Canvas
        style={{ position: "absolute", inset: 0 }}
        camera={{
          position: VIEW_IDLE.pos,
          fov: FOV_IDLE,
          near: 0.1,
          far: 300,
        }}
      >
        <color attach="background" args={["#08060a"]} />
        <ambientLight intensity={1.6} color="#ffe6c2" />
        <hemisphereLight args={["#ffeed6", "#3a2c20", 1.3]} />

        <Suspense fallback={null}>
          <Room />
          <Spot queenRef={queenRef} />
          <Queen pos={queenPos} />
          <ClosedScroll queenRef={queenRef} offsetRef={scrollRef} onOpen={requestOpen} />
          <SceneReady/>
        </Suspense>

        <Rig paused={open} zoomed={zoomed} />
      </Canvas>

      <div className="about-vignette" />

      {!open && (
        <p className="hint">{zoomed ? "Double-click to step back" : "Double-click to approach"}</p>
      )}

      {open && <ScrollModal onClose={() => setOpen(false)} />}
    </section>
  );
};

export default About;