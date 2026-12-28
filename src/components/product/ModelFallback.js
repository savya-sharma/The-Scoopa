"use client";

// ModelFallback — the product as an image, shown whenever there is no 3D
// model (or while one loads, or if it fails). In order of preference:
//   1. pack.sequence  pre-rendered 360° frames: the spin angle scrubs them
//   2. pack.image     a packaging render: the spin angle tilts it
//   3. PackBox        the Scoopa box with its wrapper artwork,
//                     which genuinely turns in 3D
// All three follow the same spin angle and fill the same slot, so
// real assets replace the placeholder without any layout change.
import { useRef } from "react";
import PackBox, { PACK_TILT, PACK_TURN } from "@/components/product/PackBox";
import { categoryById } from "@/data/products";

export default function ModelFallback({ product, angleRef, hidden = false, priority = false }) {
  const body = useRef(null);
  const img = useRef(null);
  const pk = product.pack;

  if (angleRef) {
    angleRef.current = (angle) => {
      if (pk.sequence?.length && img.current) {
        const n = pk.sequence.length;
        const i = ((Math.round((angle / 360) * n) % n) + n) % n;
        if (img.current.dataset.src !== pk.sequence[i]) {
          img.current.src = pk.sequence[i];
          img.current.dataset.src = pk.sequence[i];
        }
      } else if (pk.image && img.current) {
        const turn = Math.sin((angle * Math.PI) / 180);
        img.current.style.transform = `perspective(900px) rotateY(${turn * 18}deg)`;
      } else if (body.current) {
        body.current.style.transform = `rotateX(${PACK_TILT}deg) rotateY(${PACK_TURN + angle}deg)`;
      }
    };
  }

  return (
    <div className="model-fallback" style={hidden ? { opacity: 0, visibility: "hidden" } : undefined}>
      {pk.sequence?.length || pk.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={img}
          className="model-fallback__img"
          src={pk.sequence?.[0] || pk.image.src}
          width={pk.image?.width}
          height={pk.image?.height}
          alt=""
          draggable="false"
          fetchPriority={priority ? "high" : undefined}
        />
      ) : (
        <PackBox product={product} category={categoryById(product.category)} bodyRef={body} />
      )}
    </div>
  );
}
