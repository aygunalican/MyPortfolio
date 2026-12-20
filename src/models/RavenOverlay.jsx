import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { SkeletonUtils, RoomEnvironment } from "three-stdlib";

import crowModel from "../assets/3d/crow.glb";
import letterImg from "../assets/images/contact-letter.png";

const TUNE = true;
const EYE_TINT = true; 

const CFG = {
  heightPx: 170,
  yaw: -Math.PI / 2 + 0.6,
  flyYaw: -Math.PI / 2 - 0.8, 
  turnSec: 1.3,
  idleEnd: 6.5,
  takeoffFrom: 6.5,
  airborneAt: 7.0,
  flapA: 7.0,
  flapB: 8.2,
  flapSpeed: 1, 
  loopBlend: 0.2, 

  mainClipName: "",
  loopClipName: "", 
  landFrom: 9.9,
  landEnd: 10.5,
  flightSec: 3.8,
  returnSec: 3.4,
  carryPx: 104,
  scroll: { dyPx: 0, dzPx: 0, yaw: 0, tilt: 0 },
};

const ROLL_DELAY = 0.3;
const ROLL_SEC = 1.5;
const MOVE_SEC = 0.85;

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (t) => t * t * (3 - 2 * t);
const lerp = THREE.MathUtils.lerp;

const bezier = (a, b, c, d, t, out) => {
  const u = 1 - t;
  return out.set(
    u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x,
    u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y,
    u * u * u * a.z + 3 * u * u * t * b.z + 3 * u * t * t * c.z + t * t * t * d.z
  );
};


const segOf = (rig) => {
  const a = rig.dedicated ? 0 : CFG.flapA;
  const b = rig.dedicated ? rig.loopDur : CFG.flapB;
  const P = Math.max(0.3, b - a);
  const O = Math.min(CFG.loopBlend, P * 0.4);
  return { a, b, P, O, C: P - O };
};

const setLoop = (rig, lt, w) => {
  const { loopA, loopB } = rig;
  if (w <= 0.0001) {
    loopA.weight = 0;
    loopB.weight = 0;
    return;
  }
  const { a, O, C } = segOf(rig);
  const tau = (((lt * CFG.flapSpeed) % C) + C) % C;
  const inO = tau - (C - O); 
  const wb = inO > 0 ? ease(clamp01(inO / O)) : 0;
  loopA.time = a + O + tau;
  loopB.time = a + Math.max(0, inO);
  loopA.weight = w * (1 - wb);
  loopB.weight = w * wb;
};


const ROLL = { t: 9, r0: 4, nx: 320 };
const K = ROLL.t / (2 * Math.PI);
const rOf = (l) => Math.sqrt(ROLL.r0 * ROLL.r0 + (ROLL.t * l) / Math.PI);
const LY = 0.35;
const LZ = 0.937;

const createRoll = (tex) => {
  const NX = ROLL.nx;
  const pos = new Float32Array((NX + 1) * 6);
  const col = new Float32Array((NX + 1) * 6);
  const uv = new Float32Array((NX + 1) * 4);
  const idx = [];
  for (let i = 0; i <= NX; i++) {
    const vv = 1 - i / NX;
    uv.set([0, vv, 1, vv], i * 4);
  }
  for (let i = 0; i < NX; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);

  const body = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      map: tex,
      vertexColors: true,
      side: THREE.DoubleSide,
      alphaTest: 0.4,
      toneMapped: false,
    })
  );
  body.frustumCulled = false;

  const obj = new THREE.Group();
  obj.add(body);
  return { obj, bodyGeo: geo };
};

const updateRoll = (parts, p, W, H) => {
  const NX = ROLL.nx;
  const { r0 } = ROLL;
  const L = Math.max(p * H, 1e-3);
  const rL = rOf(L);
  const thL = (rL - r0) / K;

  const bp = parts.bodyGeo.attributes.position.array;
  const bc = parts.bodyGeo.attributes.color.array;
  for (let i = 0; i <= NX; i++) {
    const ss = (i / NX) * H;
    let a = ss;
    let z = 0;
    let nd = 1;
    if (ss < L) {
      const r = rOf(ss);
      const psi = thL - (r - r0) / K;
      const sn = Math.sin(psi);
      const cs = Math.cos(psi);
      a = L - r * sn;
      z = rL - r * cs;
      nd = Math.max(0, Math.min(1, (sn * LY - cs * LZ) / LZ));
    }
    const y = H - a;
    const sh = 0.5 + 0.5 * nd;
    const o = i * 6;
    bp[o] = 0;
    bp[o + 1] = y;
    bp[o + 2] = z;
    bp[o + 3] = W;
    bp[o + 4] = y;
    bp[o + 5] = z;
    bc[o] = bc[o + 1] = bc[o + 2] = sh;
    bc[o + 3] = bc[o + 4] = bc[o + 5] = sh;
  }
  parts.bodyGeo.attributes.position.needsUpdate = true;
  parts.bodyGeo.attributes.color.needsUpdate = true;
};

function Env() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = rt.texture;
    if ("environmentIntensity" in scene) scene.environmentIntensity = 0.8;
    return () => {
      scene.environment = null;
      rt.dispose();
      pm.dispose();
    };
  }, [gl, scene]);
  return null;
}

function Raven({ phase, perchRef, rollRef, onFlown, onLand }) {
  const { camera, size } = useThree();
  const paper = useTexture(letterImg);
  const { scene, animations } = useGLTF(crowModel);
  const clone = useMemo(() => SkeletonUtils.clone(scene), [scene]);

  const parts = useMemo(() => {
    paper.colorSpace = THREE.SRGBColorSpace;
    paper.anisotropy = 4;
    return createRoll(paper);
  }, [paper]);

  const root = useRef();
  const flyGroup = useRef();
  const rollGroup = useRef();

  const rig = useMemo(() => {
    const matNames = [];
    clone.traverse((c) => {
      if (!(c.isMesh || c.isSkinnedMesh)) return;
      c.frustumCulled = false;
      const mats = Array.isArray(c.material) ? c.material : [c.material];
      mats.forEach((m) => {
        if (!m) return;
        matNames.push(m.name || c.name);
        ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap"].forEach((key) => {
          if (m[key]) m[key].anisotropy = 8;
        });
        if ("envMapIntensity" in m) m.envMapIntensity = 1;
        if (EYE_TINT && /eye/i.test(`${m.name} ${c.name}`) && m.emissive) {
          m.emissive = new THREE.Color("#6b2612");
          m.emissiveIntensity = 0.55;
        }
        m.needsUpdate = true;
      });
    });
 
    console.log(
      "CLIPS",
      animations.map((c) => ({ name: c.name, duration: +c.duration.toFixed(2) })),
      "MATERIALS",
      matNames
    );

    const mainClip = animations.find((c) => c.name === CFG.mainClipName) || animations[0];
    const loopSrc =
      (CFG.loopClipName && animations.find((c) => c.name === CFG.loopClipName)) ||
      animations.find(
        (c) => c !== mainClip && /fly|flap|glide/i.test(c.name) && !/take|land|idle/i.test(c.name)
      ) ||
      null;

    const mixer = new THREE.AnimationMixer(clone);
    const mk = (clip) => {
      const act = mixer.clipAction(clip.clone());
      act.play();
      act.weight = 0;
      return act;
    };
    const idle = mk(mainClip);
    const fly = mk(mainClip);
    const loopA = mk(loopSrc || mainClip);
    const loopB = mk(loopSrc || mainClip);
    idle.time = 0;
    idle.weight = 1;
    fly.time = CFG.takeoffFrom;
    mixer.update(0);
    clone.updateMatrixWorld(true);

    let lf = null;
    let rf = null;
    clone.traverse((o) => {
      if (/L_Foot/.test(o.name)) lf = o;
      if (/R_Foot/.test(o.name)) rf = o;
    });

    idle.time = 0;
    mixer.update(0);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    lf.getWorldPosition(a);
    rf.getWorldPosition(b);

    return {
      mixer,
      idle,
      fly,
      loopA,
      loopB,
      dedicated: !!loopSrc,
      loopDur: loopSrc ? loopSrc.duration : 0,
      lf,
      rf,
      standH: box.max.y - box.min.y || 1,
      anchor: new THREE.Vector3((a.x + b.x) / 2, box.min.y, (a.z + b.z) / 2),
    };
  }, [clone, animations]);

  const st = useRef({
    mode: "perched",
    it: Math.random() * 5,
    ct: 0,
    lt: 0, 
    w: 0,
    u: 0,
    r: 1,
    tau: 0,
    settle: 0,
    landR: 0.1,
  });

  const rs = useRef({
    state: "hidden",
    t: 0,
    p: -1,
    W: 686,
    H: 470,
    rl: 40,
    cx: 0,
    cy: 0,
    rot: 0,
  });

  const flownRef = useRef(onFlown);
  const landRef = useRef(onLand);
  flownRef.current = onFlown;
  landRef.current = onLand;

  const tune = useRef({ yaw: CFG.yaw, heightPx: CFG.heightPx });

  const wpp =
    (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z) / size.height;

  const v = useMemo(
    () => ({
      p0: new THREE.Vector3(),
      p1: new THREE.Vector3(),
      p2: new THREE.Vector3(),
      p3: new THREE.Vector3(),
      ray: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      fa: new THREE.Vector3(),
      fb: new THREE.Vector3(),
      lc: new THREE.Vector3(),
      c: new THREE.Vector3(),
      t0: new THREE.Vector3(),
      t1: new THREE.Vector3(),
      tt: new THREE.Vector3(),
      off: new THREE.Vector3(),
      e0: new THREE.Euler(),
    }),
    []
  );

  const toWorld = (x, y, z, out) => {
    v.ray.set((x / size.width) * 2 - 1, -(y / size.height) * 2 + 1, 0.5).unproject(camera);
    v.dir.copy(v.ray).sub(camera.position).normalize();
    const t = (z - camera.position.z) / v.dir.z;
    return out.copy(camera.position).addScaledVector(v.dir, t);
  };

  useEffect(() => {
    const s = st.current;
    const q = rs.current;
    if (phase === "folding") {
      const info = rollRef.current || {};
      q.state = "rolling";
      q.t = -ROLL_DELAY;
      q.p = -1;
      q.W = info.w || 686;
      q.H = info.h || 470;
      q.cx = info.cx || 0;
      q.cy = info.cy || 0;
      q.rot = info.rot || 0;
      q.rl = rOf(q.H);
      parts.obj.position.set(-q.W / 2, -q.H / 2, 0);
      updateRoll(parts, 0, q.W, q.H);
    } else if (phase === "flying" && s.mode === "perched") {
      s.mode = "takeoff";
      s.ct = CFG.takeoffFrom;
      s.lt = 0;
      s.w = 0;
      s.u = 0;
      q.state = "carried";
    } else if (phase === "idle") {
      if (s.mode === "gone") {
        s.mode = "returning";
        s.r = 1;
        s.ct = 0;
        s.lt = 0;
        s.w = 1;
      } else if (q.state !== "hidden") {
        q.state = "hidden";
      }
    }
  }, [phase]); 

  useEffect(() => {
    if (!TUNE) return undefined;
    const onKey = (e) => {
      if (e.target && e.target.closest && e.target.closest("input,textarea")) return;
      const t = tune.current;
      let changed = true;
      if (e.key === ",") t.yaw -= 0.15;
      else if (e.key === ".") t.yaw += 0.15;
      else if (e.key === "-") t.heightPx = Math.max(60, t.heightPx - 10);
      else if (e.key === "=") t.heightPx += 10;
      else if (e.key === "[") CFG.flapA = +(CFG.flapA - 0.1).toFixed(2);
      else if (e.key === "]") CFG.flapA = +(CFG.flapA + 0.1).toFixed(2);
      else if (e.key === ";") CFG.flapB = +(CFG.flapB - 0.1).toFixed(2);
      else if (e.key === "'") CFG.flapB = +(CFG.flapB + 0.1).toFixed(2);
      else if (e.key === "9") CFG.flapSpeed = Math.max(0.3, +(CFG.flapSpeed - 0.1).toFixed(2));
      else if (e.key === "0") CFG.flapSpeed = +(CFG.flapSpeed + 0.1).toFixed(2);
      else if (e.key === "i") {
        console.log(
          "CLIPS",
          animations.map((c) => ({ name: c.name, duration: +c.duration.toFixed(2) }))
        );
        changed = false;
      } else changed = false;
      if (changed)
        console.log("RAVEN:", {
          yaw: +t.yaw.toFixed(2),
          heightPx: t.heightPx,
          flapA: CFG.flapA,
          flapB: CFG.flapB,
          flapSpeed: CFG.flapSpeed,
        });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [clone, animations]);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const r = root.current;
    if (!r || !flyGroup.current) return;

    const s = st.current;
    const q = rs.current;
    const g = rollGroup.current;
    const T = tune.current;
    const { idle, fly, mixer } = rig;

    r.visible = s.mode !== "gone";
    if (s.mode === "gone") {
      if (g) g.visible = false;
      return;
    }

    const el = perchRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const px = rect.left + rect.width / 2;
    const py = rect.top + rect.height / 2;
    const time = clock.elapsedTime;
    const k = THREE.MathUtils.clamp(size.width / 1400, 0.62, 1);

    toWorld(px, py, 0, v.p0);
    toWorld(px - size.width * 0.05, py - size.height * 0.24, -1.5, v.p1);
    toWorld(size.width * 0.6, size.height * 0.22, -22, v.p2);
    toWorld(size.width * 0.42, size.height * 0.34, -320, v.p3);

    let yaw = T.yaw;
    let bank = 0;
    let pitch = 0;
    let param = 0;
    let wi = 0;
    let wf = 0;
    let wl = 0;

    if (s.mode === "perched") {
      s.it += dt;
      if (s.it > CFG.idleEnd) s.it -= CFG.idleEnd;
      idle.time = s.it;
      wi = 1;
      yaw = T.yaw + Math.sin(time * 0.6) * 0.04;
    } else if (s.mode === "takeoff") {
      s.ct += dt;
      s.it += dt;
      if (s.it > CFG.idleEnd) s.it -= CFG.idleEnd;
      s.w = Math.min(1, s.w + dt / 0.25);
      idle.time = s.it;
      fly.time = Math.min(s.ct, CFG.landFrom);
      const swapAt = rig.dedicated ? CFG.airborneAt : CFG.flapA + segOf(rig).O;
      const gmix = ease(clamp01((s.ct - swapAt) / 0.25));
      if (s.ct >= swapAt) s.lt += dt;
      wi = 1 - s.w;
      wf = s.w * (1 - gmix);
      wl = s.w * gmix;

      s.u = clamp01((s.ct - (CFG.airborneAt - 0.2)) / CFG.flightSec);
      param = Math.pow(s.u, 1.25);

      const turn = ease(clamp01((s.ct - CFG.takeoffFrom - 0.2) / CFG.turnSec));
      yaw = lerp(T.yaw, CFG.flyYaw, turn);
      bank = Math.sin(Math.PI * turn) * 0.18;
      pitch = -0.1 * clamp01((s.ct - CFG.airborneAt) / 0.4) * (1 - clamp01(param * 2.5));

      if (s.u >= 1) {
        s.mode = "gone";
        r.visible = false;
        q.state = "hidden";
        if (g) g.visible = false;
        flownRef.current?.();
        return;
      }
    } else if (s.mode === "returning") {
      s.ct += dt;
      s.lt += dt;
      s.r = Math.max(0, s.r - dt / CFG.returnSec);
      wl = 1;
      param = Math.pow(s.r, 1.25);
      yaw = CFG.flyYaw + Math.PI;
      bank = Math.sin(time * 1.5) * 0.04;
      if (s.r <= 0.1) {
        s.mode = "landing";
        s.tau = 0;
        s.landR = s.r;
      }
    } else if (s.mode === "landing") {
      s.tau += dt;
      s.lt += dt;
      const dur = CFG.landEnd - CFG.landFrom;
      const f = clamp01(s.tau / dur);
      s.r = s.landR * (1 - ease(f));
      fly.time = CFG.landFrom + Math.min(dur, s.tau);
      const f1 = ease(clamp01(s.tau / 0.25));
      wf = f1;
      wl = 1 - f1;
      param = Math.pow(s.r, 1.25);
      yaw = lerp(CFG.flyYaw + Math.PI, T.yaw, ease(f));
      if (f >= 1) {
        s.mode = "settle";
        s.settle = 0;
        s.it = 0;
      }
    } else if (s.mode === "settle") {
      s.settle += dt;
      const f = clamp01(s.settle / 0.35);
      idle.time = 0;
      fly.time = CFG.landEnd;
      wi = f;
      wf = 1 - f;
      yaw = T.yaw;
      if (f >= 1) {
        s.mode = "perched";
        landRef.current?.();
      }
    }

    idle.weight = wi;
    fly.weight = wf;
    setLoop(rig, s.lt, wl);
    mixer.update(0);

    bezier(v.p0, v.p1, v.p2, v.p3, param, r.position);

    const unit = T.heightPx * k * wpp;
    flyGroup.current.scale.setScalar(unit / rig.standH);
    flyGroup.current.rotation.order = "YXZ";
    flyGroup.current.rotation.set(pitch, yaw, bank);

    r.updateMatrixWorld(true);

    if (g) {
      if (q.state === "rolling") {
        q.t += dt;
        if (q.t >= 0) {
          const p = ease(clamp01(q.t / ROLL_SEC));
          if (p !== q.p) {
            updateRoll(parts, p, q.W, q.H);
            q.p = p;
          }
          if (q.t >= ROLL_SEC) {
            q.state = "moving";
            q.t = 0;
          }
        }
      } else if (q.state === "moving") {
        q.t += dt;
      }

      g.visible = q.state !== "hidden" && !(q.state === "rolling" && q.t < 0);

      if (g.visible) {
        const f =
          q.state === "carried" ? 1 : q.state === "moving" ? ease(clamp01(q.t / MOVE_SEC)) : 0;

        rig.lf.getWorldPosition(v.fa);
        rig.rf.getWorldPosition(v.fb);
        v.fa.add(v.fb).multiplyScalar(0.5);

        toWorld(q.cx, q.cy, 0, v.lc);

        const s1 = (CFG.carryPx * k * wpp) / q.W;
        const sc = lerp(wpp, s1, f);
        const rotZ = lerp(q.rot, CFG.scroll.tilt, f);
        const rotY = f * (yaw - Math.PI + CFG.scroll.yaw);

        g.rotation.set(0, rotY, rotZ);
        g.scale.setScalar(sc);

        v.c.set(0, -q.H / 2, q.rl);
        v.e0.set(0, 0, q.rot);
        v.t0.copy(v.c).multiplyScalar(wpp).applyEuler(v.e0).add(v.lc);
        v.t1.set(
          v.fa.x,
          v.fa.y - q.rl * s1 * 0.85 - CFG.scroll.dyPx * wpp,
          v.fa.z - q.rl * s1 * 0.3 + CFG.scroll.dzPx * wpp
        );
        v.tt.lerpVectors(v.t0, v.t1, f);
        v.tt.y += Math.sin(Math.PI * f) * 70 * wpp;

        v.off.copy(v.c).multiplyScalar(sc).applyEuler(g.rotation);
        g.position.copy(v.tt).sub(v.off);
      }
    }
  });

  return (
    <>
      <group ref={root}>
        <group ref={flyGroup}>
          <group position={[-rig.anchor.x, -rig.anchor.y, -rig.anchor.z]}>
            <primitive object={clone} />
          </group>
        </group>
      </group>

      <group ref={rollGroup} visible={false}>
        <primitive object={parts.obj} />
      </group>
    </>
  );
}

const RavenOverlay = ({ phase, behind, perchRef, rollRef, onFlown, onLand }) => (
  <Canvas
    camera={{ position: [0, 0, 10], fov: 35, far: 1000 }}
    gl={{ alpha: true, antialias: true }}
    dpr={[1, 2]}
    style={{
      position: "fixed",
      inset: 0,
      zIndex: behind ? 2 : 40,
      pointerEvents: "none",
    }}
  >
    <Env />
    <ambientLight intensity={0.35} color="#b9c6dc" />
    <hemisphereLight args={["#dbe6ff", "#1a2230", 0.5]} />
    <directionalLight position={[-3, 4, 5]} intensity={2.2} color="#fff1dd" />
    <directionalLight position={[3, 2, -4]} intensity={2.4} color="#9dbcff" />
    <Suspense fallback={null}>
      <Raven
        phase={phase}
        perchRef={perchRef}
        rollRef={rollRef}
        onFlown={onFlown}
        onLand={onLand}
      />
    </Suspense>
  </Canvas>
);

useGLTF.preload(crowModel);

export default RavenOverlay;