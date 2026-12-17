"use client";

// ============================================================================
// ProductModelViewer — the one component that shows a Scoopa product,
// wherever a 3D model is planned (hero, carousel, product pages).
//
//   <ProductModelViewer product={p} interactive allowModel onFling={…} />
//
// • product.model set (GLB/GLTF) → a lazy WebGL scene (ProductScene, loaded
//   only when the viewer nears the screen, never on the server). The image
//   fallback stays visible while the model loads and comes back if it fails.
// • product.model null → the image fallback only (ModelFallback): packaging
//   render, 360° frames, or the Scoopa box with its wrapper. No WebGL.
// • allowModel=false keeps a viewer on its fallback (e.g. carousel slides
//   that aren't active, so the page never holds several WebGL contexts).
// • The same drag-to-spin works on the fallback and the model.
//
// Model config (data/products.js): { src, scale, position, rotation,
// camera: { position, fov }, floorY }
// ============================================================================
import dynamic from "next/dynamic";
import { useEffect, useImperativeHandle, useRef, useState } from "react";
import ModelFallback from "@/components/product/ModelFallback";
import { useSpin } from "@/components/product/useSpin";

const ProductScene = dynamic(() => import("@/components/product/ProductScene"), { ssr: false, loading: () => null });

let webglOK;
function canUseWebGL() {
  if (webglOK !== undefined) return webglOK;
  try {
    const c = document.createElement("canvas");
    webglOK = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webglOK = false;
  }
  return webglOK;
}

export default function ProductModelViewer({
  ref,
  product,
  interactive = true,
  allowModel = true,
  idle = 0,
  priority = false,
  className = "",
  label,
  onFling,
  onAngle,
}) {
  const area = useRef(null);
  const fallbackAngle = useRef(null);
  const sceneAngle = useRef(0);
  const [status, setStatus] = useState("none"); // none | waiting | loading | ready | error
  const [inView, setInView] = useState(false);
  const model = allowModel ? product.model : null;

  // lazy: only start loading a model once the viewer is near the screen
  useEffect(() => {
    if (!model) {
      setStatus("none");
      return;
    }
    if (!canUseWebGL()) {
      setStatus("error");
      return;
    }
    setStatus("waiting");
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "300px" });
    io.observe(area.current);
    return () => io.disconnect();
  }, [model]);

  useEffect(() => {
    if (model && inView && status === "waiting") setStatus("loading");
  }, [model, inView, status]);

  const spin = useSpin(area, {
    enabled: interactive,
    idle,
    onAngle: (a, v) => {
      sceneAngle.current = a;
      fallbackAngle.current?.(a);
      onAngle?.(a, v);
    },
    onFling,
  });

  // kick: a programmatic spin · setAngle: turn it to an exact angle (used by
  // the carousel to angle neighbours towards the centre)
  useImperativeHandle(
    ref,
    () => ({
      kick: (deg) => spin.kick(deg),
      setAngle: (deg) => {
        sceneAngle.current = deg;
        fallbackAngle.current?.(deg);
      },
      element: area.current,
    }),
    [spin],
  );

  const showScene = model && (status === "loading" || status === "ready");

  return (
    <div
      ref={area}
      className={`product-viewer${interactive ? " is-interactive" : ""} ${className}`}
      role="img"
      aria-label={label || `${product.name}: ${model ? "product model" : "packaging concept (placeholder artwork)"}`}
      tabIndex={interactive ? 0 : undefined}
      aria-roledescription={interactive ? "rotatable product" : undefined}
      data-status={status}
    >
      <ModelFallback product={product} angleRef={fallbackAngle} hidden={status === "ready"} priority={priority} />
      {showScene && (
        <ProductScene
          model={model}
          active={inView}
          angleRef={sceneAngle}
          onLoaded={() => setStatus("ready")}
          onError={() => setStatus("error")}
        />
      )}
    </div>
  );
}
