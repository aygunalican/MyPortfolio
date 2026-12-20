import { Canvas } from "@react-three/fiber";
import { Suspense, useState } from "react";
import { Castle } from "../models/Castle";
import { Dragon } from "../models/Dragon";
import { Sky } from "../models/Sky";
import { Snow } from "../models/Snow";
import HomeInfo from "../components/HomeInfo";
import { SceneReady } from "../components/SceneReady";

const CASTLE_POS = [0, -3, 0];
const CASTLE_ROT = [0, Math.PI, 0];
const CASTLE_SCALE = [0.56, 0.56, 0.56];

const Home = () => {
  const [isRotating, setIsRotating] = useState(false);
  const [currentStage, setCurrentStage] = useState(1); // 1 = Hi, I'm Aygun (qalanın ön tərəfi)

  return (
    <section
      style={{
        width: "100%",
        height: "100vh",
        position: "relative",
        background: "linear-gradient(180deg, #3a4560 0%, #1a2033 100%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          background:
            "radial-gradient(ellipse at center, rgba(5,8,20,0.1) 30%, rgba(5,8,20,0.75) 100%)",
          zIndex: 12,
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: "100px",
          left: 0,
          right: 0,
          zIndex: 20,
          display: "flex",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        <HomeInfo currentStage={currentStage} />
      </div>

      <Canvas
        style={{ width: "100%", height: "100%", position: "absolute", top: 0, left: 0 }}
        className={isRotating ? "cursor-grabbing" : "cursor-grab"}
        camera={{ near: 0.1, far: 1000, position: [0, 1, 9], fov: 50 }}
      >
        <Suspense fallback={null}>
          <Sky isRotating={isRotating} radius={600} />
          <directionalLight position={[5, 8, 5]} intensity={2.5} color="#fff4e0" />
          <ambientLight intensity={0.7} color="#c9d6f0" />
          <pointLight position={[0, 2, 3]} intensity={1.5} color="#ffb366" />

          <Castle
            isRotating={isRotating}
            stoneColor="#6b6b6b"
            windowColor="#ffcc66"
            woodColor="#6b4a2f"
            setIsRotating={setIsRotating}
            setCurrentStage={setCurrentStage}
            position={CASTLE_POS}
            rotation={CASTLE_ROT}
            scale={CASTLE_SCALE}
            mountainRadius={0.7}
            mountainFade={0.15}
          />

          <Dragon
            bodyColor="#313631"
            wingColor="#645e24"
            startX={-6}
            yLow={1.8}
            yHigh={1.8}
            zNear={2}
            zFar={-1}
            speed={0.6}
            scale={[0.002, 0.002, 0.002]}
          />

          <Dragon
            bodyColor="#49211a"
            wingColor="#0f0f0f"
            startX={5}
            direction={-1}
            yLow={-0.5}
            yHigh={0}
            zNear={-3}
            zFar={-7}
            speed={0.9}
            scale={[0.0027, 0.0027, 0.0027]}
          />

          <Snow />
          <SceneReady />
        </Suspense>
      </Canvas>
    </section>
  );
};

export default Home;