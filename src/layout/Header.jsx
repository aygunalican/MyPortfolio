import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink } from "react-router-dom";
import "../assets/css/header.css";
import logoShield from "../assets/images/logo-shield.png";
import flagAbout from "../assets/images/flag-about.png";
import flagProjects from "../assets/images/flag-projects.png";
import flagContact from "../assets/images/flag-contact.png";
import hornImg from "../assets/images/horn.png";

const SLICES = 18;

const MENU_KEY = "header-collapsed";
const DOUBLE_CLICK_MS = 260; 

const readFlag = (key) => {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
};

const saveFlag = (key, v) => {
  try {
    localStorage.setItem(key, v ? "1" : "0");
  } catch {

  }
};


const BANNERS = {
  about: {
    src: flagAbout, ar: 0.2657, lt: 0.462, step: 0.0458,
    wind: { dur: 6.3, delay: -2.9 },
  },
  projects: {
    src: flagProjects, ar: 0.2688, lt: 0.473, step: 0.0449,
    wind: { dur: 5.7, delay: -1.6 },
  },
  contact: {
    src: flagContact, ar: 0.2689, lt: 0.465, step: 0.0456,
    wind: { dur: 6.8, delay: -4.1 },
  },
};


const letterSlice = (i, lt, step) =>
  Math.min(SLICES - 1, Math.round((lt + i * step) * SLICES));

function Banner({ to, kind, index, label, ink }) {
  const { src, ar, lt, step, wind } = BANNERS[kind];

  return (
    <NavLink
      to={to}
      aria-label={label}
      className={({ isActive }) =>
        `banner banner--${kind}${isActive ? " is-active" : ""}`
      }
      style={{
        "--img": `url("${src}")`,
        "--ar": ar,
        "--lt": lt,
        "--fs": step * 1.15,
        "--ink": ink,
        "--i": index,
        "--wind-dur": `${wind.dur}s`,
        "--wind-delay": `${wind.delay}s`,
      }}
    >
      <span className="banner__cloth" aria-hidden="true">
        {Array.from({ length: SLICES }, (_, k) => (
          <span key={k} className="banner__slice" style={{ "--k": k }} />
        ))}
      </span>

      <span className="banner__label" aria-hidden="true">
        {[...label].map((ch, i) => (
          <span
            key={i}
            className="banner__letter"
            style={{ "--k": letterSlice(i, lt, step) }}
          >
            {ch}
          </span>
        ))}
      </span>
    </NavLink>
  );
}

function Logo() {
  return (
    <NavLink
      to="/"
      end
      aria-label="Ana səhifə"
      className="logo-emblem"
      style={{ "--img": `url("${logoShield}")` }}
    >
      <span className="logo-emblem__shield" aria-hidden="true" />
    </NavLink>
  );
}

function HornToggle({ collapsed, onMenu }) {
  const [bgm, setBgm] = useState(
    () => window.__bgmState || { on: true, playing: false }
  );
  const timer = useRef(null);

  useEffect(() => {
    const onState = (e) => setBgm(e.detail);
    window.addEventListener("bgm:state", onState);
    if (window.__bgmState) setBgm(window.__bgmState);
    return () => {
      window.removeEventListener("bgm:state", onState);
      clearTimeout(timer.current);
    };
  }, []);

  const handleClick = () => {
    if (timer.current) {

      clearTimeout(timer.current);
      timer.current = null;
      onMenu();
      return;
    }
  
    timer.current = setTimeout(() => {
      timer.current = null;
      window.dispatchEvent(new Event("bgm:toggle"));
    }, DOUBLE_CLICK_MS);
  };

  const muted = !bgm.on; 
  const waiting = bgm.on && !bgm.playing; 

  const cls = ["horn-btn", muted ? "is-muted" : "", waiting ? "is-waiting" : ""]
    .filter(Boolean)
    .join(" ");

  return createPortal(
    <button
      type="button"
      className={cls}
      onClick={handleClick}
      onMouseUp={(e) => e.currentTarget.blur()}
      aria-label="Horn: click toggles music, double-click toggles menu"
      aria-expanded={!collapsed}
    >
      <img src={hornImg} alt="" draggable="false" />

      {muted && (
        <svg className="horn-slash" viewBox="0 0 100 100" aria-hidden="true">
          <line className="horn-slash__shadow" x1="24" y1="22" x2="76" y2="78" />
          <line className="horn-slash__line" x1="24" y1="22" x2="76" y2="78" />
        </svg>
      )}


      <span className="horn-hint" aria-hidden="true">
        <span className="horn-hint__paper">
          1× Sound <i>·</i> 2× Menu
        </span>
      </span>
    </button>,
    document.body
  );
}

const Header = () => {
  const [collapsed, setCollapsed] = useState(() => readFlag(MENU_KEY));

  const toggleMenu = () => {
    setCollapsed((c) => {
      saveFlag(MENU_KEY, !c);
      return !c;
    });
  };

  return (
    <header className={`site-header ${collapsed ? "is-collapsed" : ""}`}>
      <nav
        className="site-header-top"
        aria-label="Əsas naviqasiya"
        aria-hidden={collapsed}
      >
        <Logo />

        <div className="nav-links">
          <Banner to="/about" kind="about" index={1} label="About" ink="#e6eaee" />
          <Banner to="/projects" kind="projects" index={2} label="Projects" ink="#ecca7a" />
          <Banner to="/contact" kind="contact" index={3} label="Contact" ink="#1c1608" />
        </div>
      </nav>

      <HornToggle collapsed={collapsed} onMenu={toggleMenu} />
    </header>
  );
};

export default Header;