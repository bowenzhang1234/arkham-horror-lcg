import { useEffect, useId, useRef } from "react";

const EYE = { cx: 50.2, cy: 51.1, openX: 10, openY: 5, irisX: 5.4, irisY: 3.6, pupilX: 1, pupilY: 3.4 };

type Pose = {
  x: number;
  y: number;
  tx: number;
  ty: number;
  blink: number;
  blinkTo: number;
  iris: number;
  irisTo: number;
  pupil: number;
  pupilTo: number;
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

/** Painted gothic card back with a bloodshot eye that darts, blinks, and sometimes goes blank. */
export function GothicCardBack({ size = "thumb", label }: { size?: "thumb" | "full"; label?: string }) {
  const clipId = useId().replace(/:/g, "");
  const rootRef = useRef<HTMLSpanElement>(null);
  const irisRef = useRef<SVGGElement>(null);
  const upperRef = useRef<SVGRectElement>(null);
  const lowerRef = useRef<SVGRectElement>(null);
  const irisDiscRef = useRef<SVGEllipseElement>(null);
  const pupilRef = useRef<SVGEllipseElement>(null);
  const glowRef = useRef<SVGEllipseElement>(null);
  const src = size === "full" ? "/art/card-back-gothic.webp" : "/art/card-back-gothic-thumb.webp";

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const iris = irisRef.current;
    const upper = upperRef.current;
    const lower = lowerRef.current;
    const disc = irisDiscRef.current;
    const pupil = pupilRef.current;
    const glow = glowRef.current;
    if (!iris || !upper || !lower || !disc || !pupil || !glow) return;
    if (reduced) {
      iris.setAttribute("transform", "translate(0 0)");
      return;
    }

    const pose: Pose = {
      x: 0, y: 0, tx: 0, ty: 0,
      blink: 0, blinkTo: 0,
      iris: 1, irisTo: 1,
      pupil: 1, pupilTo: 1,
      glow: 0, glowTo: 0,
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

    const dart = () => {
      if (Math.random() < 0.22) {
        pose.tx = 0;
        pose.ty = 0;
        pose.until = performance.now() + rand(700, 1500);
      } else {
        pose.tx = rand(-4, 4);
        pose.ty = rand(-1.4, 1.4);
        pose.until = performance.now() + rand(160, 820);
      }
      pose.phase = "gaze";
      pose.irisTo = 1;
      pose.pupilTo = 1;
      pose.glowTo = 0;
      pose.blinkTo = 0;
    };

    const step = (now: number) => {
      if (now < pose.until) return;
      if (pose.phase === "gaze") {
        const roll = Math.random();
        if (roll < 0.34) {
          pose.phase = "shut";
          pose.blinkTo = 1;
          pose.until = now + rand(70, 120);
        } else if (roll < 0.5) {
          pose.phase = "blank";
          pose.blinkTo = 0;
          pose.irisTo = 0;
          pose.pupilTo = 0;
          pose.tx = rand(-0.4, 0.4);
          pose.ty = 0;
          pose.until = now + rand(800, 1500);
        } else if (roll < 0.68) {
          pose.phase = Math.random() < 0.5 ? "slit" : "void";
          pose.pupilTo = pose.phase === "slit" ? 0.16 : 1.85;
          pose.glowTo = pose.phase === "void" ? 0.72 : 0.28;
          pose.until = now + rand(420, 900);
        } else dart();
        return;
      }
      if (pose.phase === "shut") {
        pose.phase = "open";
        pose.blinkTo = 0;
        pose.until = now + rand(90, 160);
        return;
      }
      if (pose.phase === "open") {
        if (Math.random() < 0.38) {
          pose.phase = "shut";
          pose.blinkTo = 1;
          pose.until = now + rand(50, 90);
          return;
        }
        if (Math.random() < 0.45) {
          pose.phase = "blank";
          pose.irisTo = 0;
          pose.pupilTo = 0;
          pose.until = now + rand(800, 1400);
          return;
        }
        dart();
        return;
      }
      if (pose.phase === "blank") {
        pose.phase = "return";
        pose.irisTo = 1;
        pose.pupilTo = Math.random() < 0.3 ? 1.6 : 1;
        pose.tx = rand(-3.5, 3.5);
        pose.ty = rand(-1, 1);
        pose.until = now + rand(90, 180);
        return;
      }
      dart();
    };

    let frame = 0;
    const tick = (now: number) => {
      step(now);
      const follow = cursor.near && pose.phase === "gaze" ? 0.72 : 0;
      const goalX = pose.tx * (1 - follow) + cursor.x * follow;
      const goalY = pose.ty * (1 - follow) + cursor.y * follow;
      const snap = pose.phase === "shut" || pose.phase === "return" ? 0.55 : 0.28;
      pose.x += (goalX - pose.x) * snap;
      pose.y += (goalY - pose.y) * snap;
      pose.blink += (pose.blinkTo - pose.blink) * (pose.blinkTo > pose.blink ? 0.72 : 0.38);
      pose.iris += (pose.irisTo - pose.iris) * (pose.irisTo > 0.5 ? 0.62 : 0.2);
      pose.pupil += (pose.pupilTo - pose.pupil) * 0.18;
      pose.glow += (pose.glowTo - pose.glow) * 0.12;
      const tremor = pose.phase === "void" || pose.phase === "blank" ? Math.sin(now / 28) * 0.22 : 0;
      iris.setAttribute("transform", `translate(${(pose.x + tremor).toFixed(3)} ${(pose.y).toFixed(3)})`);
      iris.setAttribute("opacity", pose.iris.toFixed(3));
      const lid = EYE.openY * clamp(pose.blink, 0, 1);
      upper.setAttribute("height", lid.toFixed(3));
      lower.setAttribute("y", String(EYE.cy));
      lower.setAttribute("height", lid.toFixed(3));
      const pupilX = EYE.pupilX * clamp(pose.pupil, 0.12, 2.1);
      const pupilY = EYE.pupilY * (pose.pupil < 1 ? clamp(0.55 + pose.pupil * 0.45, 0.35, 1) : clamp(pose.pupil, 1, 1.7));
      pupil.setAttribute("rx", pupilX.toFixed(3));
      pupil.setAttribute("ry", pupilY.toFixed(3));
      glow.setAttribute("opacity", clamp(pose.glow, 0, 0.85).toFixed(3));
      disc.setAttribute("opacity", pose.iris > 0.04 ? "1" : "0");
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
          <radialGradient id={`${clipId}-white`} cx="42%" cy="38%">
            <stop offset="0%" stopColor="#fff4ee" />
            <stop offset="55%" stopColor="#f0d2c8" />
            <stop offset="100%" stopColor="#c98b86" />
          </radialGradient>
          <radialGradient id={`${clipId}-iris`} cx="50%" cy="45%">
            <stop offset="0%" stopColor="#a32028" />
            <stop offset="55%" stopColor="#6a1018" />
            <stop offset="100%" stopColor="#2a0608" />
          </radialGradient>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <ellipse cx={EYE.cx} cy={EYE.cy} rx={EYE.openX} ry={EYE.openY} fill={`url(#${clipId}-white)`} />
          <path d="M42 49.5 C45 48.6 47 50.4 50 49.8" fill="none" stroke="#8d2430" strokeWidth="0.28" opacity="0.8" />
          <path d="M51 53.2 C54 54.1 57 52.4 59 53.4" fill="none" stroke="#7a1a24" strokeWidth="0.24" opacity="0.75" />
          <path d="M44.5 52.6 C46 53.4 47.2 52.2 48.6 53" fill="none" stroke="#a02832" strokeWidth="0.2" opacity="0.7" />
          <ellipse ref={glowRef} cx={EYE.cx} cy={EYE.cy} rx={EYE.openX} ry={EYE.openY} fill="#7a0810" opacity="0" />
          <g ref={irisRef} opacity="1">
            <ellipse ref={irisDiscRef} cx={EYE.cx} cy={EYE.cy} rx={EYE.irisX} ry={EYE.irisY} fill={`url(#${clipId}-iris)`} />
            <ellipse ref={pupilRef} cx={EYE.cx} cy={EYE.cy} rx={EYE.pupilX} ry={EYE.pupilY} fill="#070203" />
            <ellipse cx={EYE.cx - 1.1} cy={EYE.cy - 0.8} rx="0.7" ry="0.35" fill="#fff" opacity="0.55" />
          </g>
          <rect ref={upperRef} x={EYE.cx - EYE.openX - 1} y={EYE.cy - EYE.openY} width={EYE.openX * 2 + 2} height="0" fill="#120c0c" />
          <rect ref={lowerRef} x={EYE.cx - EYE.openX - 1} y={EYE.cy} width={EYE.openX * 2 + 2} height="0" fill="#1a1012" />
        </g>
      </svg>
    </span>
  );
}
