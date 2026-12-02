import { useState } from "react";
import { publicPath } from "../basePath.ts";

const EXTS = ["png", "jpg", "jpeg", "webp"];

/** Official images live in /cards. A same-named file in /art-overrides wins, and is gitignored. */
export function cardSources(code: string, back = false): string[] {
  const stem = `${code}${back ? "b" : ""}`;
  const backs = back ? [`${code}b`, code] : [stem];
  return backs.flatMap((name) =>
    ["/art-overrides/", "/cards/"].flatMap((dir) => EXTS.map((ext) => publicPath(`${dir}${name}.${ext}`))),
  );
}

/** Illustration first, then the printed card, cropped by the caller with object-fit. */
export function ArtCrop({ code, alt = "", className }: { code: string; alt?: string; className?: string }) {
  const sources = [publicPath(`/illustrations/${code}.jpg`), ...cardSources(code)];
  const [index, setIndex] = useState(0);
  if (index >= sources.length) return <div className={`art-fallback ${className ?? ""}`} />;
  return (
    <img
      className={className}
      src={sources[index]}
      alt={alt}
      draggable={false}
      onError={() => setIndex((value) => value + 1)}
    />
  );
}

export function CardImage({
  code,
  back = false,
  alt,
  className,
}: {
  code: string;
  back?: boolean;
  alt: string;
  className?: string;
}) {
  const sources = cardSources(code, back);
  const [index, setIndex] = useState(0);
  if (index >= sources.length) return <div className={`art-fallback ${className ?? ""}`} />;
  return (
    <img
      className={className}
      src={sources[index]}
      alt={alt}
      loading="lazy"
      draggable={false}
      onError={() => setIndex((value) => value + 1)}
    />
  );
}
