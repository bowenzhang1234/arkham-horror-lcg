import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { ICON_THEMES, type IconId, type IconThemeName } from "./themes.ts";

const IconThemeContext = createContext<IconThemeName>("default");

export function IconThemeProvider({ theme, children }: { theme: IconThemeName; children: ReactNode }) {
  return <IconThemeContext.Provider value={theme}>{children}</IconThemeContext.Provider>;
}

export function useIconTheme(): IconThemeName {
  return useContext(IconThemeContext);
}

export function ThemeIcon({ name }: { name: IconId }) {
  const themeName = useIconTheme();
  if (themeName === "default") return null;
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
