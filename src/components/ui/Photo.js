"use client";

// ============================================================================
// Photo — every photograph on the site goes through this component, so real
// client photography can replace placeholders by changing data only.
//
//   <Photo photo={{ src, width, height, alt }} ratio="4/5" sizes="…" reveal />
//   <Photo photo={{ src: null, placeholder: "Packaging line · photo to be supplied" }}>
//     <SomeIllustration />    ← optional art shown inside the placeholder
//   </Photo>
//
// src: null → a designed placeholder frame (hatched, with technical corner
// marks and a caption saying what the photo will be). It never pretends to
// be a real photo of a real place, person or facility.
// reveal: the frame opens with a masked image reveal as it scrolls in.
// ============================================================================
import Image from "next/image";
import { useRef } from "react";
import { useGsap } from "@/hooks/useGsap";
import { revealImage } from "@/lib/motion";

export default function Photo({ photo, ratio, sizes = "(max-width: 700px) 100vw, 50vw", reveal = false, direction = "up", priority = false, tone = "light", className = "", style, children, imgClassName = "" }) {
  const frame = useRef(null);
  useGsap(() => {
    if (reveal) revealImage(frame.current, { direction });
  }, []);
  const aspect = ratio || (photo?.width && photo?.height ? `${photo.width}/${photo.height}` : "4/3");

  return (
    <figure ref={frame} className={`photo photo--${tone} ${className}`} style={{ aspectRatio: aspect, ...style }}>
      {photo?.src ? (
        <Image className={`photo__img ${imgClassName}`} src={photo.src} alt={photo.alt || ""} fill sizes={sizes} priority={priority} draggable={false} />
      ) : (
        <div className="photo__placeholder" role="img" aria-label={photo?.placeholder || "Photo to be supplied"}>
          {children && <div className="photo__art">{children}</div>}
          <span className="photo__corner photo__corner--tl" aria-hidden="true" />
          <span className="photo__corner photo__corner--tr" aria-hidden="true" />
          <span className="photo__corner photo__corner--bl" aria-hidden="true" />
          <span className="photo__corner photo__corner--br" aria-hidden="true" />
          <span className="photo__caption t-label" aria-hidden="true">
            <span className="photo__dot" />
            {photo?.placeholder || "Photo to be supplied"}
          </span>
        </div>
      )}
    </figure>
  );
}
