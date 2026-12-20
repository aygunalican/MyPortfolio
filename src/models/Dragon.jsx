import { LoopRepeat } from "three";
import { useEffect, useLayoutEffect, useRef, useMemo } from "react";
import { useGraph, useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";

import dragonModel from "../assets/3d/dragon.glb";

export function Dragon({
  bodyColor = "#1fae7a",
  wingColor = "#1e6fd9",
  startX = -7,
  direction = 1,
  yLow = 1.8,
  yHigh = 1.8,
  zNear = 1,
  zFar = -4,
  speed = 0.8,
  ...props
}) {
  const group = useRef();
  const { scene, animations } = useGLTF(dragonModel);

  const clips = useMemo(() => animations.map((a) => a.clone()), [animations]);

  const clone = useMemo(() => {
    const c = SkeletonUtils.clone(scene);
    c.traverse((child) => {
      if (child.material) {
        child.material = child.material.clone();
      }
      if (child.isMesh || child.isSkinnedMesh) {
        child.frustumCulled = false;
      }
    });
    return c;
  }, [scene]);

  const { nodes, materials } = useGraph(clone);
  const { actions, names } = useAnimations(clips, group);
  const targetRotation = useRef(direction === 1 ? 0 : Math.PI);

  useLayoutEffect(() => {
    if (!group.current) return;
    group.current.position.set(startX, yLow, zNear);
    group.current.rotation.y = direction === 1 ? 0 : Math.PI;
    targetRotation.current = direction === 1 ? 0 : Math.PI;
  }, [startX, yLow, zNear, direction]);

  useEffect(() => {
    if (materials.Tansport_KA01_MI) {
      materials.Tansport_KA01_MI.map = null;
      materials.Tansport_KA01_MI.color.set(bodyColor);
      materials.Tansport_KA01_MI.emissive.set(bodyColor);
      materials.Tansport_KA01_MI.emissiveIntensity = 0.3;
      materials.Tansport_KA01_MI.needsUpdate = true;
    }
    if (materials.Tansport_KA02_MI) {
      materials.Tansport_KA02_MI.map = null;
      materials.Tansport_KA02_MI.color.set(wingColor);
      materials.Tansport_KA02_MI.emissive.set(wingColor);
      materials.Tansport_KA02_MI.emissiveIntensity = 0.3;
      materials.Tansport_KA02_MI.needsUpdate = true;
    }
  }, [materials, bodyColor, wingColor]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose && m.dispose());
    };
  }, [materials]);

  useEffect(() => {
    if (names.length > 0) {
      const action = actions[names[0]];
      if (!action) return;
      action.reset();
      action.setLoop(LoopRepeat, Infinity);
      action.play();
    }
  }, [actions, names]);

  const RIGHT_EDGE = 7;
  const LEFT_EDGE = -7;

  useFrame(({ clock }, rawDelta) => {
    if (!group.current) return;
    const delta = Math.min(rawDelta, 0.05);

    const x = group.current.position.x;
    const ratio = (x - LEFT_EDGE) / (RIGHT_EDGE - LEFT_EDGE);

    const diagonalY = yLow + (yHigh - yLow) * ratio;
    const wobble = Math.sin(clock.elapsedTime * 1.5 + startX) * 0.2;
    group.current.position.y = diagonalY + wobble;

    const zRatio = direction === 1 ? ratio : 1 - ratio;
    group.current.position.z = zFar + (zNear - zFar) * zRatio;

    if (x > RIGHT_EDGE) {
      targetRotation.current = Math.PI;
    } else if (x < LEFT_EDGE) {
      targetRotation.current = 0;
    }

    group.current.rotation.y +=
      (targetRotation.current - group.current.rotation.y) * 0.02;

    const dir = targetRotation.current === 0 ? 1 : -1;
    group.current.position.x += dir * speed * delta;
  });

  return (
    <group ref={group} position={[startX, yLow, zNear]} {...props} dispose={null}>
      <group name="Sketchfab_Scene">
        <group name="Sketchfab_model" rotation={[-Math.PI / 2, 0, 0]}>
          <group name="root">
            <group name="GLTF_SceneRootNode" rotation={[Math.PI / 2, 0, 0]}>
              <group name="GLTF_created_0">
                <primitive object={nodes.GLTF_created_0_rootJoint} />
                <group name="0000_Transport_KA_Skel_96">
                  <group name="0000_Transport_KA_Skel_97" />
                </group>
                <group name="0001_Transport_KA_Skel_98">
                  <group name="0001_Transport_KA_Skel_99" />
                </group>
                <skinnedMesh
                  name="Object_7"
                  geometry={nodes.Object_7.geometry}
                  material={materials.Tansport_KA01_MI}
                  skeleton={nodes.Object_7.skeleton}
                  frustumCulled={false}
                />
                <skinnedMesh
                  name="Object_10"
                  geometry={nodes.Object_10.geometry}
                  material={materials.Tansport_KA02_MI}
                  skeleton={nodes.Object_10.skeleton}
                  frustumCulled={false}
                />
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

useGLTF.preload(dragonModel);