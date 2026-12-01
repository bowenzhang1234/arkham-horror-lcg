import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { IconDensity } from "./engraved.tsx";

const DensityContext = createContext<IconDensity>("detail");

export function IconDensityProvider({ density, children }: { density: IconDensity; children: ReactNode }) {
  return <DensityContext.Provider value={density}>{children}</DensityContext.Provider>;
}

export function useIconDensity(): IconDensity {
  return useContext(DensityContext);
}
