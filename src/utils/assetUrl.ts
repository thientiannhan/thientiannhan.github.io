/**
 * Resolve a public/ asset path relative to the build base.
 * Absolute "/assets/..." URLs break when the site is served from a
 * subpath (e.g. /tian-portfolio/) instead of the domain root; using
 * import.meta.env.BASE_URL keeps dev, preview and subpath deploys working.
 */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || './';
  return `${base}${path.replace(/^\//, '')}`;
}
