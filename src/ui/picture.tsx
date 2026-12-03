import type { ImgHTMLAttributes } from "react";

const SHARED_SCENES = new Set(["01111", "01112", "01113", "01114", "01115"]);

/** Location paintings exist once, under scenes/. Card art for those codes uses that file. */
export function cardArtUrl(code: string): string {
  const base = import.meta.env.BASE_URL;
  return SHARED_SCENES.has(code) ? `${base}scenes/${code}.jpg` : `${base}illustrations/${code}.jpg`;
}

/** JPEG URL for the same asset, used when the browser skips WebP. */
export function jpegFallback(url: string): string {
  return url.replace(/\.webp(?=$|\?)/i, ".jpg");
}

export function webpSibling(url: string): string {
  return url.replace(/\.jpe?g(?=$|\?)/i, ".webp");
}

/** CSS image value: WebP first, JPEG if the browser has no WebP. */
export function imageSet(jpgUrl: string): string {
  const webp = webpSibling(jpgUrl);
  return `image-set(url("${webp}") type("image/webp"), url("${jpgUrl}") type("image/jpeg"))`;
}

export function Picture({
  src,
  alt = "",
  lazy = false,
  priority = "auto",
  ...rest
}: ImgHTMLAttributes<HTMLImageElement> & { src: string; lazy?: boolean; priority?: "high" | "low" | "auto" }) {
  const webp = webpSibling(src);
  return (
    <picture>
      {webp !== src && <source type="image/webp" srcSet={webp} />}
      <img
        {...rest}
        src={src}
        alt={alt}
        decoding="async"
        loading={lazy ? "lazy" : "eager"}
        fetchPriority={priority}
        draggable={false}
      />
    </picture>
  );
}

const warmed = new Set<string>();

/** Fetch an image after first paint so it does not compete with the opening scene. */
export function warmImage(url: string) {
  if (warmed.has(url)) return;
  warmed.add(url);
  const run = () => {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
  };
  const idle = window.requestIdleCallback?.bind(window);
  if (idle) idle(run, { timeout: 1500 });
  else window.setTimeout(run, 600);
}
