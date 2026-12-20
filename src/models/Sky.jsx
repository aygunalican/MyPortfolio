import { useEffect, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, Color, MeshBasicMaterial, Box3, Vector3 } from "three";

import skyScene from "../assets/3d/sky.glb";

export function Sky({
  isRotating,
  skyColor = "#566f91",    
  cloudColor = "rgb(167, 174, 180)",  
  radius = 400,
}) {
  const sky = useGLTF(skyScene);
  const groupRef = useRef();

  useEffect(() => {
    const box = new Box3().setFromObject(sky.scene);
    const size = new Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = (radius * 2) / maxDim;

    if (groupRef.current) {
      groupRef.current.scale.setScalar(scale);
    }

    sky.scene.traverse((child) => {
      if (child.isMesh) {
        child.frustumCulled = false;

        const originalMap = child.material?.map ?? null;

        const mat = new MeshBasicMaterial({
          map: originalMap,
          side: DoubleSide,
          depthWrite: false,
          toneMapped: false,
        });

        mat.onBeforeCompile = (shader) => {
          shader.uniforms.uSkyColor = { value: new Color(skyColor) };
          shader.uniforms.uCloudColor = { value: new Color(cloudColor) };

          shader.fragmentShader = shader.fragmentShader.replace(
            `#include <common>`,
            `#include <common>
             uniform vec3 uSkyColor;
             uniform vec3 uCloudColor;`
          );

          shader.fragmentShader = shader.fragmentShader.replace(
            `#include <map_fragment>`,
            `#include <map_fragment>
             float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
             diffuseColor.rgb = mix(uSkyColor, uCloudColor, lum);`
          );
        };

        child.material = mat;
      }
    });
  }, [sky.scene, skyColor, cloudColor, radius]);

  useFrame((_, delta) => {
    if (isRotating && groupRef.current) {
      groupRef.current.rotation.y += 0.25 * delta;
    }
  });

  return (
    <group ref={groupRef} renderOrder={-1000}>
      <primitive object={sky.scene} />
    </group>
  );
}

useGLTF.preload(skyScene);