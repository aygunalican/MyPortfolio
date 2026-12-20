import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import bgm from "../assets/audio/soundtrack.mp3";
import { createFallback } from "../assets/audio/ambience";


const MUSIC_VOLUME = 0.05; 
const AMBIENCE_VOLUME = 0.055; 
const SCENE_GAIN = { home: 1, about: 1, projects: 1, contact: 1 }; 
const FADE_MS = 2500; 
const MUSIC_FADE_OUT = 300;
const MUTE_KEY = "sound-music-muted"; 

const SCENE_BY_PATH = {
  "/": "home",
  "/about": "about",
  "/projects": "projects",
  "/contact": "contact",
};

const GESTURES = ["pointerdown", "pointerup", "touchend", "keydown", "click"];

const fileMods = import.meta.glob("../assets/audio/ambience/*.{mp3,ogg,wav,m4a}", {
  eager: true,
});

const sceneFor = (pathname) =>
  SCENE_BY_PATH["/" + (pathname.split("/")[1] || "")] || null;

const clamp01 = (v) => Math.max(0, Math.min(1, v));

const readMuted = () => {
  try {
    return sessionStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
};

const saveMuted = (v) => {
  try {
    sessionStorage.setItem(MUTE_KEY, v ? "1" : "0");
  } catch {
   
  }
};

let engine = null;
let armed = false;
let inited = false;
let keepAlive = null;

const setVol = (el, v) => {
  clearInterval(el.__fade);
  el.volume = clamp01(v);
};

const fadeTo = (el, target, ms, done) => {
  clearInterval(el.__fade);
  target = clamp01(target);
  const from = el.volume;
  if (ms <= 0 || Math.abs(from - target) < 0.001) {
    el.volume = target;
    if (done) done();
    return;
  }
  const t0 = performance.now();
  el.__fade = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    el.volume = clamp01(from + (target - from) * k);
    if (k >= 1) {
      clearInterval(el.__fade);
      if (done) done();
    }
  }, 50);
};

const emit = () => {
  if (!engine) return;
  const state = { on: engine.musicOn, playing: engine.musicPlaying };
  window.__bgmState = state;
  window.dispatchEvent(new CustomEvent("bgm:state", { detail: state }));
};

const maybeDisarm = () => {
  if (!engine || !engine.unlocked) return;
  if (engine.musicPlaying || !engine.musicOn) disarm();
};

const arm = () => {
  if (armed) return;
  armed = true;
  GESTURES.forEach((ev) => window.addEventListener(ev, onGesture, true));
};

const disarm = () => {
  if (!armed) return;
  armed = false;
  GESTURES.forEach((ev) => window.removeEventListener(ev, onGesture, true));
};

function onGesture(ev) {
  const e = getEngine();
  const onHorn = !!(ev.target && ev.target.closest && ev.target.closest(".horn-btn"));
  if (!onHorn) playMusic(); 
  applyScene(e.scene);
  if (e.ctx && e.ctx.state !== "running") e.ctx.resume().catch(() => {});
}

const getEngine = () => {
  if (engine) return engine;

  const music = new Audio(bgm);
  music.loop = true;
  music.preload = "auto";
  music.volume = MUSIC_VOLUME;

  const els = {};
  Object.entries(fileMods).forEach(([path, mod]) => {
    const name = path.split("/").pop().replace(/\.[^.]+$/, "").toLowerCase();
    const a = new Audio(mod.default);
    a.loop = true;
    a.preload = "auto";
    a.volume = 0;
    els[name] = a;
  });

  engine = {
    music,
    els,
    ctx: null,
    fallback: null,
    scene: null,
    musicOn: !readMuted(), 
    musicPlaying: false,
    unlocked: false,
  };

  window.__bgmState = { on: engine.musicOn, playing: false };

  music.addEventListener("playing", () => {
    engine.musicPlaying = true;
    engine.unlocked = true;
    emit();
    maybeDisarm();
  });
  music.addEventListener("pause", () => {
    engine.musicPlaying = false;
    emit();
  });
  music.addEventListener("error", () =>
    console.error("Musiqi faylı yüklənmədi:", music.error)
  );

  Object.entries(els).forEach(([n, a]) => {
    a.addEventListener("playing", () => {
      engine.unlocked = true;
      maybeDisarm();
    });
    a.addEventListener("error", () =>
      console.error(`Ambience faylı yüklənmədi (${n}):`, a.error)
    );
  });

  window.__sound = {
    info: () => ({
      scene: engine.scene,
      musicOn: engine.musicOn,
      musicPlaying: engine.musicPlaying,
      unlocked: engine.unlocked,
      ambienceFiles: Object.keys(engine.els),
      ambiencePlaying: Object.entries(engine.els)
        .filter(([, a]) => !a.paused)
        .map(([n, a]) => `${n} (səs ${a.volume.toFixed(2)})`),
      fallback: engine.ctx ? engine.ctx.state : "istifadə olunmur",
    }),
  };

  return engine;
};

const playMusic = () => {
  const e = getEngine();
  if (!e.musicOn) return; 
  setVol(e.music, MUSIC_VOLUME);
  e.music.play().catch(() => {});
};

const sceneTarget = (name) => clamp01(AMBIENCE_VOLUME * (SCENE_GAIN[name] ?? 1));

const ensureFallback = () => {
  const e = getEngine();
  if (e.fallback) return e.fallback;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    e.ctx = ctx;
    e.fallback = createFallback(ctx, AMBIENCE_VOLUME);
    ctx.onstatechange = () => {
      if (ctx.state === "running") {
        e.unlocked = true;
        syncFallback();
        maybeDisarm();
      }
    };
  } catch (err) {
    console.error("Ehtiyat atmosfer yaradıla bilmədi:", err);
  }
  return e.fallback;
};

const syncFallback = () => {
  const e = getEngine();
  const needs = e.scene && !e.els[e.scene];
  if (!needs) {
    if (e.fallback && e.ctx && e.ctx.state === "running") e.fallback.setScene(null, FADE_MS / 1000);
    return;
  }
  const fb = ensureFallback();
  if (!fb) return;
  if (e.ctx.state === "running") fb.setScene(e.scene, FADE_MS / 1000);
  else e.ctx.resume().catch(() => {});
};

const applyScene = (name) => {
  const e = getEngine();
  e.scene = name;

  Object.entries(e.els).forEach(([n, el]) => {
    if (n === name) {
      el.play()
        .then(() => fadeTo(el, sceneTarget(n), FADE_MS))
        .catch(() => {});
    } else if (!el.paused) {
      fadeTo(el, 0, FADE_MS, () => el.pause());
    }
  });

  syncFallback();
};

const toggleMusic = () => {
  const e = getEngine();
  if (!e.musicOn) {
    e.musicOn = true;
    saveMuted(false);
    emit();
    playMusic();
  } else if (!e.musicPlaying) {
    playMusic(); 
  } else {
    e.musicOn = false;
    saveMuted(true);
    emit();
    fadeTo(e.music, 0, MUSIC_FADE_OUT, () => e.music.pause());
    maybeDisarm();
  }
};

const init = () => {
  if (inited) return;
  inited = true;
  const e = getEngine();
  arm();
  playMusic(); 
  emit();
  keepAlive = setInterval(() => {
    if (document.hidden || !e.unlocked) return;
    if (e.scene) {
      const el = e.els[e.scene];
      if (el && el.paused) applyScene(e.scene);
    }
    if (e.ctx && e.ctx.state !== "running") e.ctx.resume().catch(() => {});
    if (e.musicOn && e.music.paused) playMusic();
  }, 2000);
};

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    clearInterval(keepAlive);
    disarm();
    if (engine) {
      engine.music.pause();
      Object.values(engine.els).forEach((a) => a.pause());
      if (engine.ctx) engine.ctx.close().catch(() => {});
    }
  });
}

const SoundSystem = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const onToggle = () => toggleMusic();
    window.addEventListener("bgm:toggle", onToggle);
    return () => window.removeEventListener("bgm:toggle", onToggle);
  }, []);

  useEffect(() => {
    init();
    applyScene(sceneFor(pathname));
  }, [pathname]);

  return null;
};

export default SoundSystem;

if (typeof window !== "undefined") getEngine();