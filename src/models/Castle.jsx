import { a } from "@react-spring/three";
import { useEffect, useRef, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import castleModel from "../assets/3d/castle.glb";

export function Castle({
  isRotating,
  setIsRotating,
  setCurrentStage,
  mountainRadius = 3.5,
  mountainFade = 1.2,
  stoneColor = null,
  windowColor = null,
  woodColor = "#ffffff",
  ...props
}) {
  const TWO_PI = Math.PI * 2;
  const QUARTER = Math.PI / 2;
  const STAGE_DIR = 1;
  const castleRef = useRef();
  const { gl, viewport } = useThree();
  const { nodes, materials } = useGLTF(castleModel);
  const lastX = useRef(0);
  const rotationSpeed = useRef(0);
  const frontRot = useRef(null);
  const lastStage = useRef(0);
  const dampingFactor = 0.95;

  useEffect(() => {
    if (materials.StoneBricksBeige015_3K) {
      materials.StoneBricksBeige015_3K.emissiveIntensity = 1.5;
      materials.StoneBricksBeige015_3K.color = new THREE.Color(stoneColor);
      materials.StoneBricksBeige015_3K.needsUpdate = true;
    }
    if (materials["Material.005"]) {
      materials["Material.005"].emissiveIntensity = 2;
      if (windowColor) {
        materials["Material.005"].color = new THREE.Color(windowColor);
      }
      materials["Material.005"].needsUpdate = true;
    }
    if (materials.WoodFlooring044_3K) {
      materials.WoodFlooring044_3K.color = new THREE.Color(woodColor);
      materials.WoodFlooring044_3K.needsUpdate = true;
    }
  }, [materials, stoneColor, windowColor, woodColor]);

  const mountainMaterial = useMemo(() => {
    const base = materials["Material.001"];
    if (!base) return null;

    const mat = base.clone();
    mat.transparent = true;

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uRadius = { value: mountainRadius };
      shader.uniforms.uFade = { value: mountainFade };

      shader.vertexShader = shader.vertexShader.replace(
        `#include <common>`,
        `#include <common>
         varying vec3 vLocalPos;`
      );
      shader.vertexShader = shader.vertexShader.replace(
        `#include <begin_vertex>`,
        `#include <begin_vertex>
         vLocalPos = position;`
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        `#include <common>`,
        `#include <common>
         varying vec3 vLocalPos;
         uniform float uRadius;
         uniform float uFade;`
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        `#include <dithering_fragment>`,
        `#include <dithering_fragment>
         float dist = length(vLocalPos.xz);
         float alpha = 1.0 - smoothstep(uRadius, uRadius + uFade, dist);
         if (alpha <= 0.01) discard;
         gl_FragColor.a *= alpha;`
      );

      mat.userData.shader = shader;
    };

    mat.needsUpdate = true;
    return mat;
  }, [materials, mountainRadius, mountainFade]);

  const handlePointerDown = (event) => {
    event.stopPropagation();
    event.preventDefault();
    event.target.setPointerCapture(event.pointerId);
    setIsRotating(true);
    const clientX = event.touches ? event.touches[0].clientX : event.clientX;
    lastX.current = clientX;
  };

  const handlePointerUp = (event) => {
    event.stopPropagation();
    event.preventDefault();
    event.target.releasePointerCapture(event.pointerId);
    setIsRotating(false);
  };

  const handlePointerMove = (event) => {
    event.stopPropagation();
    event.preventDefault();
    if (isRotating) {
      const clientX = event.touches ? event.touches[0].clientX : event.clientX;
      const delta = (clientX - lastX.current) / viewport.width;

      castleRef.current.rotation.y += delta * 0.01 * Math.PI;
      lastX.current = clientX;
      rotationSpeed.current = delta * 0.01 * Math.PI;
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowLeft") {
      if (!isRotating) setIsRotating(true);
      castleRef.current.rotation.y += 0.005 * Math.PI;
      rotationSpeed.current = 0.007;
    } else if (event.key === "ArrowRight") {
      if (!isRotating) setIsRotating(true);
      castleRef.current.rotation.y -= 0.005 * Math.PI;
      rotationSpeed.current = -0.007;
    }
  };

  const handleKeyUp = (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      setIsRotating(false);
    }
  };

  const handleTouchStart = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setIsRotating(true);
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    lastX.current = clientX;
  };

  const handleTouchEnd = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setIsRotating(false);
  };

  const handleTouchMove = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (isRotating) {
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const delta = (clientX - lastX.current) / viewport.width;

      castleRef.current.rotation.y += delta * 0.01 * Math.PI;
      lastX.current = clientX;
      rotationSpeed.current = delta * 0.01 * Math.PI;
    }
  };

  useEffect(() => {
    const canvas = gl.domElement;
    const preventContextMenu = (e) => e.preventDefault();
    canvas.addEventListener("contextmenu", preventContextMenu);
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    canvas.addEventListener("touchstart", handleTouchStart);
    canvas.addEventListener("touchend", handleTouchEnd);
    canvas.addEventListener("touchmove", handleTouchMove);

    return () => {
      canvas.removeEventListener("contextmenu", preventContextMenu);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      canvas.removeEventListener("touchstart", handleTouchStart);
      canvas.removeEventListener("touchend", handleTouchEnd);
      canvas.removeEventListener("touchmove", handleTouchMove);
    };
  }, [gl, handlePointerDown, handlePointerUp, handlePointerMove]);

useFrame(() => {
  const castle = castleRef.current;
  if (!castle) return;


  if (frontRot.current === null) frontRot.current = castle.rotation.y;

  if (!isRotating) {
    rotationSpeed.current *= dampingFactor;
    if (Math.abs(rotationSpeed.current) < 0.001) {
      rotationSpeed.current = 0;
    }
    castle.rotation.y += rotationSpeed.current;
  }


  const d = (castle.rotation.y - frontRot.current) % TWO_PI;
  const q = ((Math.round(d / QUARTER) % 4) + 4) % 4;
  const stage = STAGE_DIR === 1 ? ((4 - q) % 4) + 1 : q + 1;

  if (stage !== lastStage.current) {
    lastStage.current = stage;
    setCurrentStage(stage);
  }
});
  return (
    <a.group ref={castleRef} {...props}>
      <group scale={10}>
        <mesh
          geometry={nodes.Object_4.geometry}
          material={mountainMaterial || materials["Material.001"]}
        />
        <mesh
          geometry={nodes.Object_5.geometry}
          material={mountainMaterial || materials["Material.001"]}
        />
      </group>
      <group position={[-2.753, 5.776, -4.792]} rotation={[0, 0.314, 0]} scale={[0.251, 0.226, 0.251]}>
        <mesh geometry={nodes.Object_7.geometry} material={materials.StoneBricksBeige015_3K} />
        <mesh geometry={nodes.Object_8.geometry} material={materials['Material.004']} />
      </group>
      <group position={[-2.753, 7.225, -4.792]} rotation={[0, -1.257, 0]} scale={[0.251, 0.226, 0.251]}>
        <mesh geometry={nodes.Object_12.geometry} material={materials.StoneBricksBeige015_3K} />
        <mesh geometry={nodes.Object_13.geometry} material={materials['Material.004']} />
        <mesh geometry={nodes.Object_14.geometry} material={materials.WoodFlooring044_3K} />
      </group>
      <group position={[-2.753, 5.967, -4.792]} rotation={[0, 0.314, 0]} scale={[0.05, 0.027, 0.251]}>
        <mesh geometry={nodes.Object_20.geometry} material={materials.StoneBricksBeige015_3K} />
        <mesh geometry={nodes.Object_21.geometry} material={materials.WoodFlooring044_3K} />
      </group>
      <group position={[-1.902, 4.079, -4.543]} rotation={[0, -0.271, 0]} scale={[0.468, 0.468, 0.824]}>
        <mesh geometry={nodes.Object_25.geometry} material={materials.StoneBricksBeige015_3K} />
        <mesh geometry={nodes.Object_26.geometry} material={materials['Material.004']} />
      </group>
      <group position={[-2.304, 5.086, -4.792]} rotation={[0, 0.133, 0]} scale={0.209}>
        <mesh geometry={nodes.Object_32.geometry} material={materials.StoneBricksBeige015_3K} />
        <mesh geometry={nodes.Object_33.geometry} material={materials['Material.004']} />
        <mesh geometry={nodes.Object_34.geometry} material={materials.WoodFlooring044_3K} />
      </group>
      <group position={[4.037, 6.498, -2.795]} rotation={[0, -0.789, 0]} scale={0.524}>
        <mesh geometry={nodes.Object_58.geometry} material={materials.StoneBricksBeige015_3K} />
        <mesh geometry={nodes.Object_59.geometry} material={materials['Material.004']} />
        <mesh geometry={nodes.Object_60.geometry} material={materials.WoodFlooring044_3K} />
      </group>
      <group position={[4.914, 6.28, -3.955]} rotation={[-Math.PI, 1.503, -Math.PI]} scale={[0.117, 0.105, 0.117]}>
        <mesh geometry={nodes.Object_74.geometry} material={materials.StoneBricksBeige015_3K} />
        <mesh geometry={nodes.Object_75.geometry} material={materials['Material.004']} />
        <mesh geometry={nodes.Object_76.geometry} material={materials.WoodFlooring044_3K} />
      </group>
      <group position={[2.347, 5.596, -3.906]} scale={[0.182, 0.268, 0.182]}>
        <mesh geometry={nodes.Object_80.geometry} material={materials.StoneBricksBeige015_3K} />
        <mesh geometry={nodes.Object_81.geometry} material={materials['Material.004']} />
        <mesh geometry={nodes.Object_82.geometry} material={materials.WoodFlooring044_3K} />
      </group>
      <group position={[2.534, 4.256, -4.292]} rotation={[0, 0.237, 0]} scale={[0.513, 0.415, 0.513]}>
        <mesh geometry={nodes.Object_84.geometry} material={materials.StoneBricksBeige015_3K} />
        <mesh geometry={nodes.Object_85.geometry} material={materials['Material.004']} />
        <mesh geometry={nodes.Object_86.geometry} material={materials.WoodFlooring044_3K} />
      </group>
      <group position={[-3.061, 5.549, -6.005]} rotation={[0, 0.313, 0]} scale={[0.057, 0.038, 0.057]}>
        <mesh geometry={nodes.Object_90.geometry} material={materials.StoneBricksBeige015_3K} />
        <mesh geometry={nodes.Object_91.geometry} material={materials.WoodFlooring044_3K} />
      </group>
      <group position={[-3.023, 6.088, -5.887]} rotation={[0, 0.314, 0]} scale={[0.094, 0.084, 0.094]}>
        <mesh geometry={nodes.Object_97.geometry} material={materials.StoneBricksBeige015_3K} />
        <mesh geometry={nodes.Object_98.geometry} material={materials['Material.004']} />
        <mesh geometry={nodes.Object_99.geometry} material={materials.WoodFlooring044_3K} />
      </group>
      <mesh geometry={nodes.Object_10.geometry} material={materials.StoneBricksBeige015_3K} position={[-2.753, 6.507, -4.792]} rotation={[0, 0.314, 0]} scale={[0.216, 0.561, 0.216]} />
      <mesh geometry={nodes.Object_16.geometry} material={materials.StoneBricksBeige015_3K} position={[-3.023, 5.071, -5.887]} rotation={[0, 0.313, 0]} scale={[0.103, 0.268, 0.103]} />
      <mesh geometry={nodes.Object_18.geometry} material={materials['Material.002']} position={[-2.753, 8.102, -4.792]} rotation={[Math.PI, -0.314, 0]} scale={[-0.013, 0.168, 0.013]} />
      <mesh geometry={nodes.Object_23.geometry} material={materials.StoneBricksBeige015_3K} position={[-3.023, 4.812, -5.887]} rotation={[0, 0.314, 0]} scale={[0.107, 0.096, 0.107]} />
      <mesh geometry={nodes.Object_28.geometry} material={materials.StoneBricksBeige015_3K} position={[-2.698, 5.565, -4.394]} rotation={[0, -1.426, 0]} scale={[0.078, 0.295, 0.295]} />
      <mesh geometry={nodes.Object_30.geometry} material={materials.StoneBricksBeige015_3K} position={[-2.361, 4.795, -4.328]} rotation={[-Math.PI, 0.28, -Math.PI]} scale={[0.078, 0.295, 0.295]} />
      <mesh geometry={nodes.Object_36.geometry} material={materials.StoneBricksBeige015_3K} position={[-1.472, 4.377, -4.071]} rotation={[0, -0.276, 0]} scale={[0.078, 0.295, 0.295]} />
      <mesh geometry={nodes.Object_38.geometry} material={materials.StoneBricksBeige015_3K} position={[-1.312, 3.992, -4.636]} rotation={[0, -0.276, 0]} scale={[0.078, 0.295, 0.295]} />
      <mesh geometry={nodes.Object_40.geometry} material={materials.StoneBricksBeige015_3K} position={[-1.143, 3.624, -4.588]} rotation={[-Math.PI, 0.276, -Math.PI]} scale={[0.078, 0.295, 0.295]} />
      <mesh geometry={nodes.Object_42.geometry} material={materials.StoneBricksBeige015_3K} position={[-1.053, 3.262, -4.368]} rotation={[0, -0.276, 0]} scale={[0.078, 0.295, 0.295]} />
      <mesh geometry={nodes.Object_44.geometry} material={materials.StoneBricksBeige015_3K} position={[-0.024, 2.805, -4.74]} rotation={[0, -0.17, 0]} scale={[1.954, 0.39, 0.066]} />
      <mesh geometry={nodes.Object_46.geometry} material={materials.StoneBricksBeige015_3K} position={[1.363, 3.195, -4.502]} rotation={[0, 0.313, 0]} scale={[0.202, 0.268, 0.202]} />
      <mesh geometry={nodes.Object_48.geometry} material={materials.StoneBricksBeige015_3K} position={[-1.097, 3.195, -4.955]} rotation={[0, 0.313, 0]} scale={[0.202, 0.268, 0.202]} />
      <mesh geometry={nodes.Object_50.geometry} material={materials.StoneBricksBeige015_3K} position={[0.043, 2.649, -5.128]} rotation={[0, 0.313, 0]} scale={[0.382, 0.268, 0.382]} />
      <mesh geometry={nodes.Object_52.geometry} material={materials.StoneBricksBeige015_3K} position={[-0.024, 3.311, -2.494]} rotation={[-Math.PI, 0.17, -Math.PI]} scale={[1.954, 0.39, 0.066]} />
      <mesh geometry={nodes.Object_56.geometry} material={materials.StoneBricksBeige015_3K} position={[3.344, 5.503, -2.926]} scale={[0.969, 0.907, 0.969]} />
      <mesh geometry={nodes.Object_62.geometry} material={materials.StoneBricksBeige015_3K} position={[4.552, 6.046, -3.932]} rotation={[0, 1.543, 0]} scale={[0.078, 0.295, 0.295]} />
      <mesh geometry={nodes.Object_64.geometry} material={materials.StoneBricksBeige015_3K} position={[4.077, 5.669, -3.945]} rotation={[0, 1.543, 0]} scale={[0.078, 0.295, 0.295]} />
      <mesh geometry={nodes.Object_66.geometry} material={materials.StoneBricksBeige015_3K} position={[3.606, 5.294, -3.958]} rotation={[0, 1.543, 0]} scale={[0.078, 0.295, 0.295]} />
      <mesh geometry={nodes.Object_68.geometry} material={materials.StoneBricksBeige015_3K} position={[3.131, 4.916, -3.971]} rotation={[0, 1.543, 0]} scale={[0.078, 0.295, 0.295]} />
      <mesh geometry={nodes.Object_70.geometry} material={materials.StoneBricksBeige015_3K} position={[2.656, 4.545, -3.984]} rotation={[0, 1.543, 0]} scale={[0.078, 0.295, 0.295]} />
      <mesh geometry={nodes.Object_72.geometry} material={materials.StoneBricksBeige015_3K} position={[4.914, 5.342, -3.955]} rotation={[-Math.PI, -0.149, -Math.PI]} scale={[0.103, 0.268, 0.103]} />
      <mesh geometry={nodes.Object_78.geometry} material={materials.StoneBricksBeige015_3K} position={[4.914, 5.083, -3.955]} rotation={[-Math.PI, -0.15, -Math.PI]} scale={[0.107, 0.096, 0.107]} />
      <mesh geometry={nodes.Object_88.geometry} material={materials.StoneBricksBeige015_3K} position={[0.195, 3.007, -2.681]} rotation={[0, -0.236, 0]} scale={[0.736, 0.31, 0.185]} />
      <mesh geometry={nodes.Object_93.geometry} material={materials.StoneBricksBeige015_3K} position={[-1.426, 5.127, -3.051]} rotation={[0, 0.256, 0]} scale={0.18} />
      <mesh geometry={nodes.Object_95.geometry} material={materials['Material.005']} position={[-1.426, 5.457, -3.051]} scale={0.094} />
    </a.group>
  );
}

useGLTF.preload(castleModel);