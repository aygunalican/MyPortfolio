import { Link } from "react-router-dom";
import "../assets/css/homeinfo.css";

const HomeInfo = ({ currentStage }) => {
  let text = null;
  let link = null;

  if (currentStage === 1) {
    text = (
      <>
        Hi, I'm <span>Aygun</span>
        <br />
        A Front-End Developer
      </>
    );
  } else if (currentStage === 2) {
    text = <>Skilled in modern front-end tools, always learning something new.</>;
    link = { to: "/about", label: "Learn more" };
  } else if (currentStage === 3) {
    text = <>A few projects I've built recently. Take a look.</>;
    link = { to: "/projects", label: "Visit my projects" };
  } else if (currentStage === 4) {
    text = <>Have a project in mind? Let's talk about it.</>;
    link = { to: "/contact", label: "Let's talk" };
  }

  if (!text) return null;


  return (
    <div className="home-info-wrap" key={currentStage}>
      <div className="scroll-box">
        <div className="scroll-inner">
          <p className="scroll-text">{text}</p>
          {link && (
            <Link to={link.to} className="scroll-btn">
              {link.label}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default HomeInfo;