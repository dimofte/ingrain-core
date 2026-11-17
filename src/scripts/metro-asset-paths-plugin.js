/* eslint-env node */
/**
 * Metro asset plugin: keeps exported web asset paths deployable on Cloudflare Pages.
 *
 * `expo export` writes each asset to, and references it from, its `httpServerLocation`.
 * For package assets that path mirrors the pnpm layout
 * (`/assets/node_modules/.pnpm/<pkg>/node_modules/...`). Cloudflare Pages does not
 * upload `node_modules` folders, so those files are missing in production and the SPA
 * fallback answers them with `index.html`.
 *
 * Renames, in export builds only:
 *   `node_modules` segment -> `nm`
 *   leading-dot segment    -> same name without the dot (`.pnpm` -> `pnpm`)
 *
 * The dev server is untouched: it resolves asset URLs back to files on disk.
 */
const EXPORT_MARKER = '?export_path=';

function rewriteLocation(location) {
  const markerIndex = location.indexOf(EXPORT_MARKER);
  if (markerIndex === -1) return location;
  const head = location.slice(0, markerIndex + EXPORT_MARKER.length);
  const tail = location
    .slice(head.length)
    .split('/')
    .map((segment) => {
      if (segment === 'node_modules') return 'nm';
      if (segment.startsWith('.') && segment !== '.' && segment !== '..') return segment.slice(1);
      return segment;
    })
    .join('/');
  return head + tail;
}

module.exports = function metroAssetPathsPlugin(assetData) {
  return { ...assetData, httpServerLocation: rewriteLocation(assetData.httpServerLocation) };
};
module.exports.rewriteLocation = rewriteLocation;
