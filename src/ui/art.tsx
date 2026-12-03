import { useState } from "react";
import { Picture, cardArtUrl } from "./picture.tsx";

const EXTS = ["png", "jpg", "jpeg", "webp"];

/** Official images live in /cards. A same-named file in /art-overrides wins, and is gitignored. */
export function cardSources(code: string, back = false): string[] {
  const stem = `${code}${back ? "b" : ""}`;
  const backs = back ? [`${code}b`, code] : [stem];
  return backs.flatMap((name) =>
    [`${import.meta.env.BASE_URL}art-overrides/`, `${import.meta.env.BASE_URL}cards/`].flatMap((dir) => EXTS.map((ext) => `${dir}${name}.${ext}`)),
  );
}

/** Illustration first, then the printed card, cropped by the caller with object-fit. */
export function ArtCrop({ code, alt = "", className }: { code: string; alt?: string; className?: string }) {
  const sources = [cardArtUrl(code), ...cardSources(code)];
  const [index, setIndex] = useState(0);
  if (index >= sources.length) return <div className={`art-fallback ${className ?? ""}`} />;
  return (
    <Picture
      className={className}
      src={sources[index]}
      alt={alt}
      lazy
      priority="low"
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
    <Picture
      className={className}
      src={sources[index]}
      alt={alt}
      lazy
      priority="low"
      onError={() => setIndex((value) => value + 1)}
    />
  );
}
