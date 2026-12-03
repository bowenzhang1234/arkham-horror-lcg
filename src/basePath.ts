/** Public-file URL including the Vite base (`/` locally; Pages sets `/arkham-horror-lcg/`). */
export function publicPath(path: string): string {
  const base = import.meta.env.BASE_URL || "/";
  if (/^(?:[a-z]+:|\/\/)/i.test(path) || path.startsWith(base)) return path;
  return `${base}${path.replace(/^\//, "")}`;
}
