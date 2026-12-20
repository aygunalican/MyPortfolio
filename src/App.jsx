import { Routes, Route, useLocation } from "react-router-dom";
import Header from "./layout/Header";
import Home from "./pages/Home";
import About from "./pages/About";
import PageLoader from "./components/PageLoader";
import SoundSystem from "./components/SoundSystem";
import ProjectsMap from "./pages/ProjectsMap";
import Contact from "./pages/Contact";
// import Projects from "./pages/Projects";
// import Contact from "./pages/Contact";

function App() {
  const { pathname } = useLocation();

  return (
    <>

      <SoundSystem />
      <PageLoader key={pathname} />

      <div className="app-header">
        <Header />
      </div>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/projects" element={<ProjectsMap />} />
        <Route path="/contact" element={<Contact />} />

      </Routes>
    </>
  );
}

export default App;