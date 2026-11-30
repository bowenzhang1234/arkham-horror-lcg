import { useState } from "react";

const EXTS = ["png", "jpg", "jpeg", "webp"];

/** Official images live in /cards. A same-named file in /art-overrides wins, and is gitignored. */
export function cardSources(code: string, back = false): string[] {
  const stem = `${code}${back ? "b" : ""}`;
  const backs = back ? [`${code}b`, code] : [stem];
  return backs.flatMap((name) =>
    ["/art-overrides/", "/cards/"].flatMap((dir) => EXTS.map((ext) => `${dir}${name}.${ext}`)),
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
