import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { EngravedIcon, type IconDensity } from "./engraved.tsx";
import { IconDensityProvider, useIconDensity } from "./density.tsx";
import { ICON_THEMES, type IconId, type IconThemeName } from "./themes.ts";

export type { IconDensity };
export { IconDensityProvider, useIconDensity };

const IconThemeContext = createContext<IconThemeName>("engraving");

export function IconThemeProvider({ theme, children }: { theme: IconThemeName; children: ReactNode }) {
  return <IconThemeContext.Provider value={theme}>{children}</IconThemeContext.Provider>;
}

export function useIconTheme(): IconThemeName {
  return useContext(IconThemeContext);
}

export function ThemeIcon({ name, density }: { name: IconId; density?: IconDensity }) {
  const themeName = useIconTheme();
  const fromCard = useIconDensity();
  if (themeName === "default") return null;
  if (themeName === "engraving") return <EngravedIcon name={name} density={density ?? fromCard} />;
  const theme = ICON_THEMES[themeName];
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {theme.icons[name].map((d, index) => (
        <path
          key={index}
          d={d}
          fill={theme.mode === "fill" ? "currentColor" : "none"}
          fillRule="evenodd"
          stroke={theme.mode === "stroke" ? "currentColor" : "none"}
          strokeWidth={theme.strokeWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
