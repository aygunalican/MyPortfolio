import { useCallback, useEffect, useRef, useState } from "react";
import scrollImg from "../assets/images/scroll-vertical.png";
import "../assets/css/scrollmodal.css";

const CLOSE_TIME = 1450;

const about =
  "I am Aygün Alijanova, a Front-End Developer and Computer Engineering graduate. " +
  "I build clean, responsive and lively interfaces with React and TypeScript, " +
  "and I am growing into full-stack development with Python, SQL and Java (Spring).";

const skills = [
  {
    label: "Front-End",
    items: [
      "HTML5",
      "CSS3",
      "JavaScript (ES6+)",
      "TypeScript",
      "React.js",
      "Next.js",
      "Redux",
      "Zustand",
      "Tailwind CSS",
      "Bootstrap 5",
    ],
  },
  {
    label: "Data & Tools",
    items: ["REST APIs", "Supabase", "JWT Authentication", "Git & GitHub", "Vercel"],
  },
  { label: "Back-End", items: ["Python", "SQL", "Java"] },
  { label: "Languages", items: ["English (B2–C1)", "Azerbaijani (native)"] },
];

const experience = [
  {
    year: "Sep 2026 – now",
    role: "Web Developer Intern",
    place: "Vektor Group",
    note: "Building custom client websites with React.",
  },
  {
    year: "Jul – Aug 2026",
    role: "Front-End Development Intern",
    place: "DevJoint",
    note: "Finished the program with 97.5/100 and Honors.",
  },
  {
    year: "Apr – Aug 2026",
    role: "Front-End Development Intern",
    place: "EVO Academy",
    note: "Built UI features with React and TypeScript in a startup.",
  },
  {
    year: "Mar – Jun 2026",
    role: "Junior Developer",
    place: "Webluna Software",
    note: "Worked on a commercial project, live at Brilliant.az.",
  },
  {
    year: "2025",
    role: "Front-End Development Intern",
    place: "CodeAlpha",
    note: "Built React components and integrated REST APIs.",
  },
];

const education = [
  {
    year: "2022 – 2026",
    title: "Bachelor of Computer Engineering",
    place: "ASOIU",
    note: "Admission score 623/700.",
  },
  {
    year: "2025 – 2026",
    title: "Front-End Development Program",
    place: "Matrix Academy",
    note: "Scholarship-based.",
  },
  {
    year: "Ongoing",
    title: "Back-End Development Course",
    place: "AlievSpace",
    note: "Java Core completed, Spring in progress.",
  },
];

const links = [
  { label: "GitHub", text: "github.com/aygunalican", href: "https://github.com/aygunalican" },
  { label: "Email", text: "elicanovaaygun@gmail.com", href: "mailto:elicanovaaygun@gmail.com" },
];

const certificates =
  "Front-End Development and Programming with JavaScript (Meta, Coursera); " +
  "DevJoint Frontend Development Track, Honors.";

const ScrollModal = ({ onClose, onCloseStart }) => {
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const timer = useRef();

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    if (onCloseStart) onCloseStart();
    timer.current = setTimeout(onClose, CLOSE_TIME);
  }, [onClose, onCloseStart]);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  let step = 0;
  const ink = () => ({ animationDelay: `${1 + step++ * 0.2}s` });

  return (
    <div className={`scroll-overlay ${closing ? "closing" : ""}`} onClick={close}>
      <div className={`scroll-modal ${closing ? "closing" : ""}`} onClick={close}>
        <div className="scroll-reveal" style={{ backgroundImage: `url(${scrollImg})` }}>
          <div className="scroll-content">
            <h2 className="ink scroll-title" style={ink()}>About Me</h2>
            <p className="ink" style={ink()}>{about}</p>

            <h3 className="ink" style={ink()}>Skills</h3>
            {skills.map((group) => (
              <p className="ink" style={ink()} key={group.label}>
                <strong>{group.label}:</strong> {group.items.join(" · ")}
              </p>
            ))}

            <h3 className="ink" style={ink()}>Experience</h3>
            {experience.map((item) => (
              <p className="ink" style={ink()} key={item.place}>
                <strong>{item.year}</strong> — {item.role}, {item.place}. {item.note}
              </p>
            ))}

            <h3 className="ink" style={ink()}>Education</h3>
            {education.map((item) => (
              <p className="ink" style={ink()} key={item.place}>
                <strong>{item.year}</strong> — {item.title}, {item.place}. {item.note}
              </p>
            ))}
            <p className="ink" style={ink()}>
              <strong>Certificates</strong> — {certificates}
            </p>

            <h3 className="ink" style={ink()}>Find Me</h3>
            {links.map((item) => (
              <p className="ink" style={ink()} key={item.label}>
                <strong>{item.label}:</strong>{" "}
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                >
                  {item.text}
                </a>
              </p>
            ))}
            <p className="ink" style={ink()}>
              Prefer a raven? Send me a letter on the Contact page.
            </p>
          </div>
        </div>

        <button
          className="scroll-close"
          onClick={(e) => {
            e.stopPropagation();
            close();
          }}
        >
          ✕
        </button>
      </div>
    </div>
  );
};

export default ScrollModal;