"use client";

// ============================================================================
// ProductScene — the WebGL product stage (React Three Fiber). Loaded lazily
// by ProductModelViewer, only when a flavour has a `model`.
//
// • controlled lighting: soft ambient, a warm key light with a soft shadow,
//   a cool rim light; a shadow-catching floor
// • camera, scale, position and rotation come from the model config
// • follows the viewer's spin angle (drag) with easing
// • stops rendering when off screen; R3F frees the GPU context on unmount
// • any load/parse error is caught and reported (the viewer then keeps
//   showing the image fallback)
// ============================================================================
import { Component, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

class ModelBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    if (process.env.NODE_ENV !== "production") console.warn("[Scoopa] product model failed to load:", error?.message || error);
    this.props.onError?.(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// Loads the model with an explicit promise (not Suspense), so a missing or
// broken file is a handled error: onError, and the fallback stays up.
function Model({ config, angleRef, onLoaded, onError }) {
  const [gltf, setGltf] = useState(null);
  const group = useRef(null);
  const base = config.rotation || [0, 0, 0];
  const cb = useRef({ onLoaded, onError });
  cb.current = { onLoaded, onError };

  useEffect(() => {
    let alive = true;
    new GLTFLoader()
      .loadAsync(config.src)
      .then((g) => {
        if (!alive) return;
        g.scene.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        });
        setGltf(g);
        cb.current.onLoaded?.();
      })
      .catch((err) => {
        if (!alive) return;
        if (process.env.NODE_ENV !== "production") console.warn("[Scoopa] product model failed to load:", err?.message || err);
        cb.current.onError?.(err);
      });
    return () => {
      alive = false;
    };
  }, [config.src]);

  useFrame((_, dt) => {
    const g = group.current;
    if (!gltf) return;
    if (!g) return;
    const target = base[1] + ((angleRef?.current || 0) * Math.PI) / 180;
    g.rotation.y += (target - g.rotation.y) * Math.min(1, dt * 8);
  });

  return (
    <group ref={group} position={config.position || [0, 0, 0]} rotation={base} scale={config.scale || 1}>
      {gltf && <primitive object={gltf.scene} />}
    </group>
  );
}

export default function ProductScene({ model, active = true, angleRef, onLoaded, onError }) {
  const camera = { position: model.camera?.position || [0, 0.4, 4.2], fov: model.camera?.fov || 32 };
  return (
    <Canvas
      className="product-scene"
      shadows="percentage"
      dpr={[1, 1.75]}
      camera={camera}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} />
      <directionalLight position={[-4, 2, -3]} intensity={0.6} color="#bfe9ff" />
      <ModelBoundary onError={onError}>
        <Model config={model} angleRef={angleRef} onLoaded={onLoaded} onError={onError} />
      </ModelBoundary>
      <mesh rotation-x={-Math.PI / 2} position-y={model.floorY ?? -1} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <shadowMaterial opacity={0.16} />
      </mesh>
    </Canvas>
  );
}
