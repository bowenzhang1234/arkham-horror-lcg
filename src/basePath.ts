/** Public-file URL including the Vite base (`/` locally is not used; Pages uses `/arkham-horror-lcg/`). */
export function publicPath(path: string): string {
  const base = import.meta.env.BASE_URL || "/";
  return `${base}${path.replace(/^\//, "")}`;
}
