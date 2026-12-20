
const rand = (a, b) => a + Math.random() * (b - a);

function whiteLoop(ctx, seconds) {
  const sr = ctx.sampleRate;
  const fade = Math.floor(sr * 1.5);
  const total = Math.floor(sr * seconds) + fade;
  const raw = new Float32Array(total);
  for (let i = 0; i < total; i++) raw[i] = Math.random() * 2 - 1;

  const L = total - fade;
  const buf = ctx.createBuffer(1, L, sr);
  const d = buf.getChannelData(0);
  for (let i = 0; i < L; i++) {
    let v = raw[i];
    if (i < fade) {
      const t = i / fade;
      v = raw[i] * t + raw[L + i] * (1 - t);
    }
    d[i] = v * 0.8;
  }
  return buf;
}

export function createFallback(ctx, volume = 0.08) {
  const master = ctx.createGain();
  master.gain.value = volume;
  master.connect(ctx.destination);

  const white = whiteLoop(ctx, 8);

  const chain = (...nodes) => {
    const list = nodes.filter(Boolean);
    for (let i = 0; i < list.length - 1; i++) list[i].connect(list[i + 1]);
    return list[list.length - 1];
  };

  const pan = (v) => {
    if (!ctx.createStereoPanner) return null;
    const p = ctx.createStereoPanner();
    p.pan.value = v;
    return p;
  };

  const loopSrc = () => {
    const s = ctx.createBufferSource();
    s.buffer = white;
    s.loop = true;
    s.start(0, rand(0, 6));
    return s;
  };

  const ramp = (param, to, t) => {
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(to, now + t);
  };


  const every = (fn, minMs, maxMs, firstMs) => {
    let alive = true;
    let t = null;
    const run = () => {
      if (!alive) return;
      fn();
      t = setTimeout(run, rand(minMs, maxMs));
    };
    t = setTimeout(run, firstMs !== undefined ? firstMs : rand(minMs, maxMs));
    return () => {
      alive = false;
      clearTimeout(t);
    };
  };


  const wind = (dest, { base = 0.1, peak = 0.9, freq = 520 } = {}) => {
    const chans = [-0.7, 0.7].map((p, i) => {
      const f = freq * (1 + i * 0.18);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 170;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = f;
      bp.Q.value = 1.1;
      const g = ctx.createGain();
      g.gain.value = base;
      chain(loopSrc(), hp, bp, g, pan(p), dest);
      return { g, bp, f };
    });

    const gust = (c) => {
      const now = ctx.currentTime;
      const up = rand(3, 5);
      const down = rand(5, 8);
      const top = peak * rand(0.55, 1);

      c.g.gain.cancelScheduledValues(now);
      c.g.gain.setValueAtTime(c.g.gain.value, now);
      c.g.gain.linearRampToValueAtTime(top, now + up);
      c.g.gain.linearRampToValueAtTime(base, now + up + down);
      c.bp.frequency.cancelScheduledValues(now);
      c.bp.frequency.setValueAtTime(c.bp.frequency.value, now);
      c.bp.frequency.linearRampToValueAtTime(c.f * 1.45, now + up);
      c.bp.frequency.linearRampToValueAtTime(c.f, now + up + down);
    };

    return () => {
      const stops = chans.map((c, i) =>
        every(() => gust(c), 6000, 12000, i === 0 ? 400 : 2800)
      );
      return () => stops.forEach((s) => s());
    };
  };


  const fire = (dest, { level = 0.3, crackleBoost = 1, crackleMin = 120, crackleMax = 650 } = {}) => {

    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 400;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2600;
    const g = ctx.createGain();
    g.gain.value = level * 0.5;
    chain(loopSrc(), hp, lp, g, dest);

    const pop = (when, boost) => {
      const s = ctx.createBufferSource();
      s.buffer = white;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = rand(1200, 4200);
      bp.Q.value = 1.1;
      const dur = rand(0.015, 0.05);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(rand(0.35, 1) * boost, when);
      pg.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      chain(s, bp, pg, pan(rand(-0.7, 0.7)), dest);
      s.start(when, rand(0, 6), dur + 0.02);
    };

    return () => {
      const flicker = every(
        () => {
          g.gain.setTargetAtTime(level * rand(0.25, 0.8), ctx.currentTime, 0.35);
        },
        350,
        1000,
        0
      );
      const crackle = every(
        () => {
          const t = ctx.currentTime + 0.01;
          const n = 1 + Math.floor(rand(0, 3));
          for (let i = 0; i < n; i++) pop(t + i * rand(0.02, 0.08), crackleBoost);
        },
        crackleMin,
        crackleMax
      );
      return () => {
        flicker();
        crackle();
      };
    };
  };

  const merge = (...starters) => () => {
    const stops = starters.map((s) => s());
    return () => stops.forEach((s) => s());
  };

  const defs = {

    home: (out) => wind(out, { base: 0.1, peak: 0.9, freq: 520 }),
 
    about: (out) =>
      merge(
        wind(out, { base: 0.04, peak: 0.35, freq: 420 }),
        fire(out, { level: 0.1, crackleBoost: 0.45, crackleMin: 700, crackleMax: 2600 })
      ),

    projects: (out) => fire(out, { level: 0.35, crackleBoost: 1, crackleMin: 120, crackleMax: 650 }),

    contact: (out) => wind(out, { base: 0.08, peak: 0.7, freq: 460 }),
  };

  const built = {};
  const get = (name) => {
    if (built[name]) return built[name];
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(master);
    const starter = defs[name](gain);
    let stop = null;
    built[name] = {
      gain,
      offTimer: null,
      on() {
        if (!stop && starter) stop = starter();
      },
      off() {
        if (stop) {
          stop();
          stop = null;
        }
      },
    };
    return built[name];
  };

  let current = null;

  return {

    setScene(name, t = 2.5) {
      const next = name && defs[name] ? get(name) : null;
      if (next === current) return;
      if (current) {
        const old = current;
        ramp(old.gain.gain, 0, t);
        old.offTimer = setTimeout(() => old.off(), t * 1000);
      }
      current = next;
      if (next) {
        clearTimeout(next.offTimer);
        next.on();
        ramp(next.gain.gain, 1, t);
      }
    },
  };
}