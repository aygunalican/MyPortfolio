import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Canvas } from "@react-three/fiber";
import { useProgress } from "@react-three/drei";
import { Snow } from "../models/Snow";
import swordImg from "../assets/images/sword.png";
import bgGif from "../assets/images/loader.gif";
import "../assets/css/pageloader.css";

const preloadBg = new Image();
preloadBg.src = bgGif;

const MIN_TIME_FIRST = 2200; 
const MIN_TIME_NEXT = 900;
const MAX_TIME_FIRST = 15000; 
const MAX_TIME_NEXT = 8000; 
const FALLBACK_MS = 2500; 
const SETTLE_TIME = 400; 
const IDLE_CHECK = 700; 
const LEAVE_TIME = 1300;

let hasLoadedOnce = false;

const pageHasCanvas = () =>
  Array.from(document.querySelectorAll("canvas")).some(
    (c) => !c.closest(".loader") && !c.closest("[data-skip-loader]")
  );

const PageLoader = () => {
  const { progress, active } = useProgress();

  const first = useRef(!hasLoadedOnce).current;
  const minTime = first ? MIN_TIME_FIRST : MIN_TIME_NEXT;
  const maxTime = first ? MAX_TIME_FIRST : MAX_TIME_NEXT;

  const peak = useRef(0);
  const live = useRef({ progress, active });
  live.current = { progress, active };

  const [visible, setVisible] = useState(first);
  const [hasCanvas, setHasCanvas] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [ramp, setRamp] = useState(0);
  const [forced, setForced] = useState(false);
  const [idle, setIdle] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);


  useLayoutEffect(() => {
    if (pageHasCanvas()) {
      setHasCanvas(true);
      setVisible(true);
    } else if (!first && !live.current.active) {
      setGone(true); 
    }

    // Canvas bir az gec əlavə olunarsa
    const id = setTimeout(() => {
      if (pageHasCanvas()) {
        setHasCanvas(true);
        setVisible(true);
      }
    }, 300);
    return () => clearTimeout(id);
  }, [first]);

 
  useEffect(() => {
    if (window.__sceneReady) setSceneReady(true);
    const onReady = () => setSceneReady(true);
    window.addEventListener("scene:ready", onReady);
    return () => window.removeEventListener("scene:ready", onReady);
  }, []);


  useEffect(() => {
    if (!visible || !hasCanvas || sceneReady || active) return;
    const id = setTimeout(() => setSceneReady(true), FALLBACK_MS);
    return () => clearTimeout(id);
  }, [visible, hasCanvas, sceneReady, active]);

  useLayoutEffect(() => {
    if (!visible) return;
    document.body.classList.add("is-loading");
    return () => document.body.classList.remove("is-loading");
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const start = performance.now();
    const id = setInterval(() => {
      const t = performance.now() - start;
      setRamp(Math.min(t / minTime, 1) * 100);
      if (t > maxTime) setForced(true);
    }, 50);
    return () => clearInterval(id);
  }, [visible, minTime, maxTime]);

  useEffect(() => {
    if (!visible) return;
    const id = setTimeout(() => {
      if (!live.current.active && live.current.progress === 0) setIdle(true);
    }, IDLE_CHECK);
    return () => clearTimeout(id);
  }, [visible]);

  const capped = hasCanvas && !sceneReady && !forced ? 96 : 100;
  const raw = forced || idle || sceneReady ? ramp : Math.min(ramp, progress);
  peak.current = Math.max(peak.current, Math.min(raw, capped));
  const shown = peak.current;

  const assetsOk = hasCanvas ? sceneReady : (progress >= 100 && !active) || idle;
  const ready = visible && ramp >= 100 && (assetsOk || forced);


  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => {
      const s = window.__bgmState;
      const blocked = first && s && s.on && !s.playing;
      if (blocked) setWaiting(true);
      else setLeaving(true);
    }, SETTLE_TIME);
    return () => clearTimeout(id);
  }, [ready, first]);

  useEffect(() => {
    if (!waiting) return;
    let t = null;
    const events = ["pointerdown", "keydown", "touchend"];

    const go = () => {
      clearTimeout(t);
      t = setTimeout(() => setLeaving(true), 150);
    };

    const onState = (e) => {
      const d = e.detail;
      if (d && (d.playing || !d.on)) setLeaving(true);
    };

    events.forEach((ev) => window.addEventListener(ev, go, true));
    window.addEventListener("bgm:state", onState);
    return () => {
      clearTimeout(t);
      events.forEach((ev) => window.removeEventListener(ev, go, true));
      window.removeEventListener("bgm:state", onState);
    };
  }, [waiting]);

  useEffect(() => {
    if (!leaving) return;
    hasLoadedOnce = true;
    document.body.classList.remove("is-loading");
    const id = setTimeout(() => setGone(true), LEAVE_TIME);
    return () => clearTimeout(id);
  }, [leaving]);

  const snowEl = useMemo(
    () => (
      <Canvas
        camera={{ near: 0.1, far: 100, position: [0, 1, 9], fov: 50 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: false }}
      >
        <Snow count={1000} />
      </Canvas>
    ),
    []
  );

  if (gone || !visible) return null;

  const subText = leaving
    ? "The gates are open"
    : waiting
    ? "Click anywhere to enter the realm"
    : "The realm is being forged...";

  return createPortal(
    <div
      className={`loader ${leaving ? "leaving" : ""} ${waiting && !leaving ? "is-waiting" : ""}`}
    >
      <img className="loader-bg" src={bgGif} alt="" draggable="false" />
      <div className="loader-shade" />

      <div className="loader-snow">{snowEl}</div>

      <div className="loader-content">
        <h1 className="loader-title">Winter is coming</h1>

        <div className="sword">
          <div className="sword-inner">
            <img src={swordImg} className="sword-base" alt="" draggable="false" />
            <img
              src={swordImg}
              className="sword-hot"
              alt=""
              draggable="false"
              style={{ clipPath: `inset(0 0 ${100 - shown}% 0)` }}
            />
          </div>
        </div>

        <p className="loader-percent">{Math.round(shown)}%</p>
        <p className={`loader-sub ${waiting && !leaving ? "is-prompt" : ""}`}>{subText}</p>
      </div>
    </div>,
    document.body
  );
};

export default PageLoader;