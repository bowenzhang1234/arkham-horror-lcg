import { useEffect, useId, useRef } from "react";
import { publicPath } from "../basePath.ts";

const EYE = { cx: 50.2, cy: 51.1, openX: 10, openY: 5.15, irisX: 4.15, irisY: 2.85, slitX: 0.42, slitY: 2.55 };

type Pose = {
  x: number;
  y: number;
  tx: number;
  ty: number;
  blink: number;
  blinkTo: number;
  iris: number;
  irisTo: number;
  void: number;
  voidTo: number;
  glow: number;
  glowTo: number;
  until: number;
  phase: "gaze" | "shut" | "open" | "blank" | "return" | "slit" | "void";
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/** Painted gothic card back. The eye blinks and hollows out; it never draws a bright cartoon sclera. */
export function GothicCardBack({ size = "thumb", label }: { size?: "thumb" | "full"; label?: string }) {
  const clipId = useId().replace(/:/g, "");
  const rootRef = useRef<HTMLSpanElement>(null);
  const irisRef = useRef<SVGGElement>(null);
  const upperRef = useRef<SVGRectElement>(null);
  const lowerRef = useRef<SVGRectElement>(null);
  const voidRef = useRef<SVGEllipseElement>(null);
  const glowRef = useRef<SVGEllipseElement>(null);
  const src = publicPath(size === "full" ? "/art/card-back-gothic.webp" : "/art/card-back-gothic-thumb.webp");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const iris = irisRef.current;
    const upper = upperRef.current;
    const lower = lowerRef.current;
    const hollow = voidRef.current;
    const glow = glowRef.current;
    if (!iris || !upper || !lower || !hollow || !glow) return;
    if (reduced) {
      iris.setAttribute("opacity", "0");
      hollow.setAttribute("opacity", "0");
      glow.setAttribute("opacity", "0");
      upper.setAttribute("height", "0");
      lower.setAttribute("height", "0");
      return;
    }

    const pose: Pose = {
      x: 0, y: 0, tx: 0, ty: 0,
      blink: 0, blinkTo: 0,
      iris: 0.82, irisTo: 0.82,
      void: 0, voidTo: 0,
      glow: 0.08, glowTo: 0.08,
      until: performance.now() + rand(280, 700),
      phase: "gaze",
    };
    const cursor = { x: 0, y: 0, near: false };

    const onMove = (event: MouseEvent) => {
      const box = rootRef.current?.getBoundingClientRect();
      if (!box) return;
      const cx = box.left + box.width * (EYE.cx / 100);
      const cy = box.top + box.height * (EYE.cy / 100);
      const dx = event.clientX - cx;
      const dy = event.clientY - cy;
      cursor.near = Math.hypot(dx, dy) < Math.max(180, box.width * 2.4);
      cursor.x = clamp((dx / box.width) * 14, -3.2, 3.2);
      cursor.y = clamp((dy / box.height) * 10, -1.1, 1.1);
    };
    window.addEventListener("mousemove", onMove);

    const gaze = () => {
      pose.phase = "gaze";
      pose.irisTo = 0.84;
      pose.voidTo = 0;
      pose.glowTo = 0.1;
      pose.blinkTo = 0;
      if (Math.random() < 0.22) {
        pose.tx = 0;
        pose.ty = 0;
        pose.until = performance.now() + rand(700, 1500);
      } else {
        pose.tx = rand(-3.6, 3.6);
        pose.ty = rand(-1.15, 1.15);
        pose.until = performance.now() + rand(140, 760);
      }
    };

    const step = (now: number) => {
      if (now < pose.until) return;
      if (pose.phase === "gaze") {
        const roll = Math.random();
        if (roll < 0.36) {
          pose.phase = "shut";
          pose.blinkTo = 1;
          pose.until = now + rand(55, 110);
        } else if (roll < 0.52) {
          pose.phase = "blank";
          pose.blinkTo = 0;
          pose.irisTo = 0.05;
          pose.voidTo = 0.92;
          pose.glowTo = 0.34;
          pose.tx = rand(-0.35, 0.35);
          pose.ty = 0;
          pose.until = now + rand(720, 1400);
        } else if (roll < 0.68) {
          pose.phase = "void";
          pose.irisTo = 0.16;
          pose.voidTo = 0.78;
          pose.glowTo = 0.42;
          pose.until = now + rand(380, 820);
        } else gaze();
        return;
      }
      if (pose.phase === "shut") {
        pose.phase = "open";
        pose.blinkTo = 0;
        pose.until = now + rand(70, 140);
        return;
      }
      if (pose.phase === "open") {
        if (Math.random() < 0.42) {
          pose.phase = "shut";
          pose.blinkTo = 1;
          pose.until = now + rand(40, 80);
          return;
        }
        if (Math.random() < 0.4) {
          pose.phase = "blank";
          pose.irisTo = 0.04;
          pose.voidTo = 0.9;
          pose.glowTo = 0.3;
          pose.until = now + rand(640, 1200);
          return;
        }
        gaze();
        return;
      }
      if (pose.phase === "blank" || pose.phase === "void") {
        pose.phase = "return";
        pose.irisTo = 0.84;
        pose.voidTo = 0;
        pose.glowTo = 0.12;
        pose.tx = rand(-3.2, 3.2);
        pose.ty = rand(-0.9, 0.9);
        pose.until = now + rand(80, 160);
        return;
      }
      gaze();
    };

    let frame = 0;
    const tick = (now: number) => {
      step(now);
      const follow = cursor.near && pose.phase === "gaze" ? 0.7 : 0;
      const goalX = pose.tx * (1 - follow) + cursor.x * follow;
      const goalY = pose.ty * (1 - follow) + cursor.y * follow;
      const snap = pose.phase === "shut" || pose.phase === "return" ? 0.62 : 0.26;
      pose.x += (goalX - pose.x) * snap;
      pose.y += (goalY - pose.y) * snap;
      pose.blink += (pose.blinkTo - pose.blink) * (pose.blinkTo > pose.blink ? 0.78 : 0.42);
      pose.iris += (pose.irisTo - pose.iris) * 0.2;
      pose.void += (pose.voidTo - pose.void) * 0.16;
      pose.glow += (pose.glowTo - pose.glow) * 0.1;
      const tremor = pose.phase === "void" || pose.phase === "blank" ? Math.sin(now / 26) * 0.28 : Math.sin(now / 180) * 0.04;
      iris.setAttribute("transform", `translate(${(pose.x + tremor).toFixed(3)} ${pose.y.toFixed(3)})`);
      iris.setAttribute("opacity", clamp(pose.iris, 0, 1).toFixed(3));
      const lid = EYE.openY * clamp(pose.blink, 0, 1);
      upper.setAttribute("height", lid.toFixed(3));
      lower.setAttribute("y", String(EYE.cy));
      lower.setAttribute("height", lid.toFixed(3));
      hollow.setAttribute("opacity", clamp(pose.void, 0, 0.94).toFixed(3));
      const breath = 0.08 + Math.sin(now / 860) * 0.05;
      glow.setAttribute("opacity", clamp(pose.glow * 0.65 + breath, 0, 0.5).toFixed(3));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return (
    <span className={`gothic-back size-${size}`} ref={rootRef} aria-hidden={label ? undefined : true} role={label ? "img" : undefined} aria-label={label}>
      <img src={src} alt="" draggable={false} />
      <svg className="gothic-eye" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <clipPath id={clipId}>
            <ellipse cx={EYE.cx} cy={EYE.cy} rx={EYE.openX} ry={EYE.openY} />
          </clipPath>
          <filter id={`${clipId}-soft`} x="-30%" y="-40%" width="160%" height="180%">
            <feGaussianBlur stdDeviation="0.45" />
          </filter>
          <radialGradient id={`${clipId}-abyss`} cx="50%" cy="50%" r="58%">
            <stop offset="0%" stopColor="#020001" stopOpacity="0.96" />
            <stop offset="52%" stopColor="#140308" stopOpacity="0.74" />
            <stop offset="100%" stopColor="#2a0408" stopOpacity="0.22" />
          </radialGradient>
          <radialGradient id={`${clipId}-iris`} cx="50%" cy="46%" r="62%">
            <stop offset="0%" stopColor="#6e070e" />
            <stop offset="68%" stopColor="#2a0408" />
            <stop offset="100%" stopColor="#020001" />
          </radialGradient>
          <linearGradient id={`${clipId}-lid-top`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#050204" />
            <stop offset="72%" stopColor="#120306" />
            <stop offset="100%" stopColor="#180406" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id={`${clipId}-lid-bot`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#050204" />
            <stop offset="72%" stopColor="#120306" />
            <stop offset="100%" stopColor="#180406" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <ellipse
          ref={glowRef}
          cx={EYE.cx}
          cy={EYE.cy}
          rx={EYE.openX + 1.6}
          ry={EYE.openY + 1.15}
          fill="none"
          stroke="#2a0408"
          strokeWidth="1.15"
          opacity="0.12"
        />
        <g clipPath={`url(#${clipId})`}>
          <ellipse ref={voidRef} cx={EYE.cx} cy={EYE.cy} rx={EYE.openX * 0.72} ry={EYE.openY * 0.86} fill={`url(#${clipId}-abyss)`} opacity="0" />
          <g ref={irisRef} className="gothic-iris" opacity="0.84" style={{ mixBlendMode: "multiply" }}>
            <ellipse cx={EYE.cx} cy={EYE.cy} rx={EYE.irisX} ry={EYE.irisY} fill={`url(#${clipId}-iris)`} />
            <ellipse cx={EYE.cx} cy={EYE.cy} rx={EYE.irisX + 0.45} ry={EYE.irisY + 0.28} fill="#020001" opacity="0.28" />
            <ellipse cx={EYE.cx} cy={EYE.cy} rx={EYE.slitX} ry={EYE.slitY} fill="#020001" />
            <ellipse cx={EYE.cx - 0.7} cy={EYE.cy - 0.55} rx="0.28" ry="0.14" fill="#4a1014" opacity="0.45" />
          </g>
          <rect
            ref={upperRef}
            x={EYE.cx - EYE.openX - 2}
            y={EYE.cy - EYE.openY - 0.4}
            width={EYE.openX * 2 + 4}
            height="0"
            fill={`url(#${clipId}-lid-top)`}
            filter={`url(#${clipId}-soft)`}
          />
          <rect
            ref={lowerRef}
            x={EYE.cx - EYE.openX - 2}
            y={EYE.cy}
            width={EYE.openX * 2 + 4}
            height="0"
            fill={`url(#${clipId}-lid-bot)`}
            filter={`url(#${clipId}-soft)`}
          />
        </g>
      </svg>
    </span>
  );
}
