import { useEffect, useRef, useState } from "react";
import emailjs from "@emailjs/browser";
import RavenOverlay from "../models/RavenOverlay";
import WaxSeal from "../components/WaxSeal";
import bgImg from "../assets/images/contact-bg.gif";
import letterImg from "../assets/images/contact-letter.png";
import initialA from "../assets/images/contact-initial-a.png";
import "../assets/css/contact.css";

const SERVICE_ID = "service_xzcvowz";
const TEMPLATE_ID = "template_dy1o6l2";
const PUBLIC_KEY = "lUvC68bDh2qD8mOCP";
const FOLD_MS = 2900;
const TUNE_PERCH = true;
const PERCH_START = { x: 80, y: 95 };
const LETTER_TILT = (1.2 * Math.PI) / 180;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const validate = ({ name, email, message }) => {
  if (name.trim().length < 2) return "Tell the raven your name.";
  if (!/^\S+@\S+\.\S+$/.test(email))
    return "The raven needs a valid address to find you.";
  if (message.trim().length < 5) return "A letter needs a few words.";
  return "";
};

const EMPTY = { name: "", email: "", service: "", message: "" };

const Contact = () => {
  const [phase, setPhase] = useState("idle");
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [round, setRound] = useState(0);
  const [perch, setPerch] = useState(PERCH_START);
  const [home, setHome] = useState(true);

  const letterRef = useRef(null);
  const perchRef = useRef(null);
  const rollRef = useRef(null);

  useEffect(() => {
    if (!TUNE_PERCH) return undefined;
    const onKey = (e) => {
      if (!e.shiftKey) return;
      if (e.target && e.target.closest && e.target.closest("input,textarea")) return;
      const step = 0.5;
      let dx = 0;
      let dy = 0;
      if (e.key === "ArrowLeft") dx = -step;
      else if (e.key === "ArrowRight") dx = step;
      else if (e.key === "ArrowUp") dy = -step;
      else if (e.key === "ArrowDown") dy = step;
      else return;
      e.preventDefault();
      setPerch((p) => {
        const n = { x: +(p.x + dx).toFixed(1), y: +(p.y + dy).toFixed(1) };
        console.log("PERCH:", n);
        return n;
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const update = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (phase !== "idle") return;

    const err = validate(form);
    if (err) return setError(err);
    setError("");

  
    const sheet = letterRef.current.querySelector(".letter__sheet");
    const sr = sheet.getBoundingClientRect();
    rollRef.current = {
      cx: sr.left + sr.width / 2,
      cy: sr.top + sr.height / 2,
      w: sheet.offsetWidth,
      h: sheet.offsetHeight,
      rot: LETTER_TILT,
    };

    setPhase("folding");

    const folded = wait(FOLD_MS);
    const sent = emailjs
      .send(
        SERVICE_ID,
        TEMPLATE_ID,
        {
          from_name: form.name,
          from_email: form.email,
          from_service: form.service,
          message: form.message,
        },
        { publicKey: PUBLIC_KEY }
      )
      .then(() => true)
      .catch((err2) => {
        console.log(err2?.text || err2);
        return false;
      });

    const [, ok] = await Promise.all([folded, sent]);

    if (ok) {
      setHome(false);
      setPhase("flying");
    } else {
      setPhase("idle");
      setError("The raven was lost in the storm. Please try again.");
    }
  };

  const writeAnother = () => {
    setForm(EMPTY);
    setError("");
    setRound((r) => r + 1);
    setPhase("idle");
  };

  const folded = phase !== "idle";
  const behind = phase === "idle" && !home;

  return (
    <section id="contact" className="contact">
      <img
        className="contact__bg contact__bg--fill"
        src={bgImg}
        alt=""
        aria-hidden="true"
      />
      <img className="contact__bg" src={bgImg} alt="" />

      <span
        className={`perch${home ? " is-home" : ""}`}
        ref={perchRef}
        style={{ left: `${perch.x}%`, top: `${perch.y}%` }}
        aria-hidden="true"
      />

      <div
        key={round}
        className={`letter-stage${folded ? " is-folded" : ""} is-${phase}`}
        style={{ "--parchment": `url("${letterImg}")` }}
      >
        <div className="letter" ref={letterRef}>
          <form className="letter__sheet" onSubmit={onSubmit} noValidate>
            <div className="letter__content">
              <header className="letter__head">
                <img className="letter__initial" src={initialA} alt="A" />
                <h1>letter for Aygun,</h1>
              </header>

              <div className="row">
                <label className="line">
                  <span>my name is</span>
                  <input
                    type="text"
                    value={form.name}
                    onChange={update("name")}
                    placeholder="your name"
                    autoComplete="name"
                    maxLength={60}
                  />
                </label>

                <label className="line">
                  <span>my raven finds me at</span>
                  <input
                    type="email"
                    value={form.email}
                    onChange={update("email")}
                    placeholder="you@email.com"
                    autoComplete="email"
                    maxLength={80}
                  />
                </label>
              </div>

              <label className="line">
                <span>I seek your craft for</span>
                <input
                  type="text"
                  value={form.service}
                  onChange={update("service")}
                  placeholder="a website, an app, a story…"
                  maxLength={80}
                />
              </label>

              <label className="line line--msg">
                <span>Hear my words:</span>
                <textarea
                  rows={3}
                  value={form.message}
                  onChange={update("message")}
                  placeholder="Write your message…"
                  maxLength={1500}
                />
              </label>

              <p className="letter__sign">
                Yours truly, <b>{form.name.trim() || "…"}</b>
              </p>

              <p className="letter__error" role="alert">
                {error}
              </p>
            </div>

            <button
              type="submit"
              className="seal-btn"
              aria-label="Seal and send by raven"
            >
              <WaxSeal />
            </button>
            <p className="seal-caption">Seal &amp; send by raven</p>
          </form>
        </div>
      </div>

      {phase === "sent" && (
        <div
          className="contact-sent"
          role="status"
          style={{ "--parchment": `url("${letterImg}")` }}
        >
          <p>The raven has flown.</p>
          <small>Your words are on their way to Aygun.</small>
          <button type="button" className="sent-btn" onClick={writeAnother}>
            <span>Write another letter</span>
          </button>
        </div>
      )}

      <div data-skip-loader style={{ display: "contents" }}>
        <RavenOverlay
          phase={phase}
          behind={behind}
          perchRef={perchRef}
          rollRef={rollRef}
          onFlown={() => setPhase("sent")}
          onLand={() => setHome(true)}
        />
      </div>
    </section>
  );
};

export default Contact;