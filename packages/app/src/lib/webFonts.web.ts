/**
 * Web typefaces. Tamagui uses the plain 'Inter' / 'Newsreader' families on web (see
 * tamagui.config.ts). The variable woff2 files ship with the app, so no request goes to a
 * third party. The build preloads the latin files (src/scripts/inject-pwa-tags.js).
 */
const LATIN =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const LATIN_EXT =
  'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';

/* eslint-disable @typescript-eslint/no-require-imports */
const FACES = [
  {
    family: 'Inter',
    weight: '100 900',
    range: LATIN,
    file: require('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'),
  },
  {
    family: 'Inter',
    weight: '100 900',
    range: LATIN_EXT,
    file: require('@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2'),
  },
  {
    family: 'Newsreader',
    weight: '200 800',
    range: LATIN,
    file: require('@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2'),
  },
  {
    family: 'Newsreader',
    weight: '200 800',
    range: LATIN_EXT,
    file: require('@fontsource-variable/newsreader/files/newsreader-latin-ext-wght-normal.woff2'),
  },
];
/* eslint-enable @typescript-eslint/no-require-imports */

export function installWebFonts(): void {
  if (typeof document === 'undefined') return;
  const style = document.createElement('style');
  style.id = 'app-fonts';
  style.textContent = FACES.map(({ family, weight, range, file }) => {
    // On web, Metro turns an asset import into its URL.
    const uri = typeof file === 'string' ? file : file.uri;
    return `@font-face{font-family:'${family}';font-style:normal;font-display:swap;font-weight:${weight};src:url('${uri}') format('woff2');unicode-range:${range}}`;
  }).join('\n');
  document.head.appendChild(style);
}
