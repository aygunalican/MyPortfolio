import React, { useState, useRef, useEffect } from "react";
import "../assets/css/projectsmap.css";
import SweetImg from "../assets/images/projects/sweet-recipes.jpg";
import AmelieImg from "../assets/images/projects/amelie-cinema.jpg";
import KanbanImg from "../assets/images/projects/kanban-board.jpg";
import BrilliantImg from "../assets/images/projects/brilliant-az.jpg";
import TodoImg from "../assets/images/projects/todo-app.jpg";
import MapImg from "../assets/images/westeros-map.jpg";
import RoomImg from "../assets/images/war-room.jpg";

const MAP_W = 1500;
const MAP_H = 800;
const ROOM_W = 1200; 
const ROOM_H = 601;
const TABLE = { cx: 640, cy: 440, w: 600, rx: 72, rz: -2 };
const PIN_H = 166;
const DEBUG = false;

const works = [
  { id: 1, title: "Kanban Board", house: "stark", place: "Winterfell", image: KanbanImg, link: "https://kanbanboard-devjoint.vercel.app/", x: 22, y: 26 },
  { id: 2, title: "Brilliant.az", house: "lannister", place: "King's Landing", image: BrilliantImg, link: "https://brilliant.az/az", x: 24.5, y: 53, team: true },
  { id: 3, title: "Sweet Recipes", house: "tyrell", place: "Highgarden", image: SweetImg, link: "https://auth-react-devjoint.vercel.app/", x: 15, y: 64 },
  { id: 4, title: "Amélie Cinema", house: "targaryen", place: "Braavos", image: AmelieImg, link: "https://amelie-cinema-project-g8ei7dut9-aygunalicans-projects.vercel.app/", x: 38, y: 41 },
  { id: 5, title: "Todo App", house: "baratheon", place: "Vaes Dothrak", image: TodoImg, link: "https://todo-app-three-pi-50.vercel.app/", x: 86, y: 49 },
];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const rand = (i) => {
  const v = Math.sin(i * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
function edge(j) {
  const N = 12;
  const pts = [];
  for (let i = 0; i < N; i++) pts.push([(i / N) * 100, 0]);
  for (let i = 0; i < N; i++) pts.push([100, (i / N) * 100]);
  for (let i = 0; i < N; i++) pts.push([100 - (i / N) * 100, 100]);
  for (let i = 0; i < N; i++) pts.push([0, 100 - (i / N) * 100]);
  const p = pts.map(([x, y], i) => {
    const px = clamp(x + (rand(i) - 0.5) * j, 0, 100);
    const py = clamp(y + (rand(i + 99) - 0.5) * j, 0, 100);
    return `${px.toFixed(1)}% ${py.toFixed(1)}%`;
  });
  return `polygon(${p.join(",")})`;
}
const EDGE_TABLE = edge(5);
const EDGE_FULL = edge(0);

function limit({ s, x, y }, vw, vh) {
  const sw = MAP_W * s;
  const sh = MAP_H * s;
  return {
    s,
    x: sw <= vw ? (vw - sw) / 2 : clamp(x, vw - sw, 0),
    y: sh <= vh ? (vh - sh) / 2 : clamp(y, vh - sh, 0),
  };
}

const place = (tx, ty, rx, rz, s) =>
  `translate(${tx}px, ${ty}px) rotateX(${rx}deg) rotateZ(${rz}deg) scale(${s}) translate(${-MAP_W / 2}px, ${-MAP_H / 2}px)`;

const Sigil = ({ house }) => {
  const [bad, setBad] = useState(false);
  if (bad) return <b className="pm-letter">{house[0].toUpperCase()}</b>;
  return <img src={`/sigils/${house}.png`} alt="" draggable="false" onError={() => setBad(true)} />;
};

const ProjectsMap = () => {
  const stageRef = useRef(null);
  const drag = useRef(null);
  const [size, setSize] = useState({ vw: window.innerWidth, vh: window.innerHeight });
  const [mode, setMode] = useState("table"); 
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const [smooth, setSmooth] = useState(false);
  const [open, setOpen] = useState(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [roomFailed, setRoomFailed] = useState(false);

  const full = mode === "full";
  const viewRef = useRef(view);
  viewRef.current = view;
  const fullRef = useRef(full);
  fullRef.current = full;
  const sizeRef = useRef(size);
  sizeRef.current = size;

  const coverScale = (vw, vh) => Math.max(vw / MAP_W, vh / MAP_H);

  const goFull = () => {
    const { vw, vh } = sizeRef.current;
    setSmooth(true);
    setOpen(null);
    setView(limit({ s: coverScale(vw, vh), x: 0, y: 0 }, vw, vh));
    setMode("full");
  };
  const goTable = () => {
    setSmooth(true);
    setOpen(null);
    setMode("table");
  };
  const toggle = () => (fullRef.current ? goTable() : goFull());

  useEffect(() => {
    const el = stageRef.current;
    const onResize = () => {
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      setSize({ vw, vh });
      if (fullRef.current) {
        setSmooth(false);
        setView(limit({ s: coverScale(vw, vh), x: 0, y: 0 }, vw, vh));
      }
    };
    onResize();
    window.addEventListener("resize", onResize);

    const onWheel = (e) => {
      if (!fullRef.current) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const { vw, vh } = sizeRef.current;
      const v = viewRef.current;
      const cx = e.clientX - r.left;
      const cy = e.clientY - r.top;
      const cover = coverScale(vw, vh);
      const s = clamp(v.s * (e.deltaY < 0 ? 1.12 : 0.89), Math.min(vw / MAP_W, vh / MAP_H), cover * 2.5);
      const wx = (cx - v.x) / v.s;
      const wy = (cy - v.y) / v.s;
      setSmooth(false);
      setView(limit({ s, x: cx - wx * s, y: cy - wy * s }, vw, vh));
    };
    el.addEventListener("wheel", onWheel, { passive: false });

    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (fullRef.current) goTable();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", onResize);
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const onPointerDown = (e) => {
    if (!fullRef.current || (e.button !== undefined && e.button !== 0)) return;
    drag.current = { sx: e.clientX, sy: e.clientY, ox: viewRef.current.x, oy: viewRef.current.y, moved: false };
    setSmooth(false);
    const move = (ev) => {
      const d = drag.current;
      const dx = ev.clientX - d.sx;
      const dy = ev.clientY - d.sy;
      if (Math.abs(dx) + Math.abs(dy) > 5) d.moved = true;
      const { vw, vh } = sizeRef.current;
      setView(limit({ s: viewRef.current.s, x: d.ox + dx, y: d.oy + dy }, vw, vh));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const onStageClick = (e) => {
    if (drag.current?.moved) return;
    if (!e.target.closest(".pm-pin")) setOpen(null);
    if (DEBUG && full && e.target.classList.contains("pm-world")) {
      const px = (e.nativeEvent.offsetX / MAP_W) * 100;
      const py = (e.nativeEvent.offsetY / MAP_H) * 100;
      console.log(`x: ${px.toFixed(1)}, y: ${py.toFixed(1)}`);
    }
  };

  const { vw, vh } = size;
  const RS = Math.max(vw / ROOM_W, vh / ROOM_H);
  const roomX = (vw - ROOM_W * RS) / 2;
  const roomY = (vh - ROOM_H * RS) * 0.8;
  const st = (TABLE.w * RS) / MAP_W;

  const transform = full
    ? place(view.x + (MAP_W / 2) * view.s, view.y + (MAP_H / 2) * view.s, 0, 0, view.s)
    : place(roomX + TABLE.cx * RS, roomY + TABLE.cy * RS, TABLE.rx, TABLE.rz, st);
  const pinScale = (full ? 1 : 0.55) / (full ? view.s : st);

  return (
    <div className="about-page">
      {!roomFailed && (
        <img
          className="pm-room"
          src={RoomImg}
          alt=""
          draggable="false"
          style={{ width: ROOM_W * RS, height: ROOM_H * RS, left: roomX, top: roomY }}
          onError={() => setRoomFailed(true)}
        />
      )}
      <div className="pm-glow" aria-hidden="true" />


      <div
        className="pm-lights"
        aria-hidden="true"
        style={{ width: ROOM_W * RS, height: ROOM_H * RS, left: roomX, top: roomY }}
      >
        <i className="pm-light" style={{ left: "38%", top: "9%", "--w": "34%", "--h": "36%" }} />
        <i className="pm-light" style={{ left: "52%", top: "13%", "--w": "26%", "--h": "30%", animationDelay: "-1.3s, -4s" }} />
        <i className="pm-light" style={{ left: "18%", top: "42%", "--w": "16%", "--h": "26%", animationDelay: "-2.1s, -2s" }} />
        <i className="pm-torch" style={{ left: "18.2%", top: "42.6%" }} />
        <i className="pm-sweep" />
      </div>


      <div
        className={`pm-maplight${full ? " off" : ""}`}
        aria-hidden="true"
        style={{
          left: roomX + TABLE.cx * RS,
          top: roomY + TABLE.cy * RS,
          width: TABLE.w * RS * 1.6,
          height: TABLE.w * RS * 0.75,
        }}
      />

      <div
        ref={stageRef}
        className={`pm-stage${smooth ? " pm-smooth" : ""}${full ? " is-full" : ""}`}
        onPointerDown={onPointerDown}
        onDoubleClick={toggle}
        onClick={onStageClick}
      >

        <div className={`pm-shadow${full ? " off" : ""}`} style={{ width: MAP_W, height: MAP_H, transform }} />

        <div
          className={`pm-world ${full ? "is-full" : "is-table"}${mapFailed ? " pm-parchment" : ""}`}
          style={{ width: MAP_W, height: MAP_H, transform, clipPath: full ? EDGE_FULL : EDGE_TABLE }}
        >
          {!mapFailed && (
            <img
              className="pm-map"
              src={MapImg}
              alt="Map of Westeros and Essos"
              draggable="false"
              onError={() => setMapFailed(true)}
            />
          )}
          <div className="pm-aged" />

          {works.map((w) => {
            const isOpen = open === w.id;
          
            const pk = full ? clamp((view.y + (w.y / 100) * MAP_H * view.s - 12) / PIN_H, 0.55, 1) : 1;
            return (
              <div
                key={w.id}
                className={`pm-pin${isOpen ? " is-open" : ""}`}
                style={{ left: `${w.x}%`, top: `${w.y}%`, "--inv": pinScale, "--pk": pk }}
              >
                <button
                  className="pm-mini"
                  tabIndex={full ? 0 : -1}
                  aria-expanded={isOpen}
                  aria-label={`${w.title}, ${w.place}${w.team ? ", team project" : ""}`}
                  onClick={() => !drag.current?.moved && setOpen(isOpen ? null : w.id)}
                  onDoubleClick={(e) => e.stopPropagation()}
                >
                  <img className="pm-shot" src={w.image} alt="" draggable="false" />
                  <span className="pm-sigil">
                    <Sigil house={w.house} />
                  </span>
                </button>
                <span className="pm-ribbon">
                  <span className="pm-title">{w.title}</span>
                </span>
                {isOpen && (
                  <>
                    <div
                      className="pm-pinpop"
                      onClick={() => !drag.current?.moved && setOpen(null)}
                      onDoubleClick={(e) => e.stopPropagation()}
                    >
                      <svg className="pm-pinshape" viewBox="0 0 100 148" aria-hidden="true">
                        <defs>
                          <linearGradient id="pmPinFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0" stopColor="#f3e6bd" />
                            <stop offset="1" stopColor="#d6bd80" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M50 146 C44 134 2 96 2 50 C2 23 23 2 50 2 C77 2 98 23 98 50 C98 96 56 134 50 146 Z"
                          fill="url(#pmPinFill)"
                          stroke="#5a4126"
                          strokeWidth="2.4"
                          strokeLinejoin="round"
                        />
                        <circle cx="50" cy="50" r="37.5" fill="none" stroke="#b8964f" strokeWidth="2.6" />
                        <circle cx="50" cy="50" r="34.5" fill="none" stroke="#5a4126" strokeWidth="1.3" />
                      </svg>
                      <img className="pm-pinimg" src={w.image} alt={w.title} draggable="false" />
                      <span className="pm-sigil pm-pinsigil">
                        <Sigil house={w.house} />
                      </span>
                      <a
                        className="pm-pinseal"
                        href={w.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open project"
                        aria-label={`Open ${w.title}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M7 17 17 7 M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </a>
                    </div>
                    <span className="pm-place">{w.place}</span>
                    {w.team && <span className="pm-team">Team project</span>}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <p className="hint">
        {full ? "Drag to roam. Double-click to return to the table." : "Double-click the map to unroll the realm."}
      </p>
      <div className="about-vignette" />
    </div>
  );
};

export default ProjectsMap;