import fs from 'fs';
import path from 'path';

// The PWA files belong to the host app; the example is the reference.
const exampleDir = path.join(process.cwd(), '..', '..', 'example', 'app');

describe('PWA manifest', () => {
  const manifestPath = path.join(exampleDir, 'public', 'manifest.json');

  it('exists and matches required PWA metadata', () => {
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

    expect(manifest.short_name).toBe('Ingrain');
    expect(manifest.name).toBe('Ingrain: Behavioral Learning');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.background_color).toBe('#151515');
    expect(manifest.theme_color).toBe('#FF6B6B');

    const icons = manifest.icons || [];
    const iconSrcs = icons.map((icon: { src: string }) => icon.src).sort();
    expect(iconSrcs).toEqual(
      ['/icons/icon-192.png', '/icons/icon-512-maskable.png', '/icons/icon-512.png'].sort()
    );

    const icon192 = icons.find((icon: { sizes: string }) => icon.sizes === '192x192');
    expect(icon192?.type).toBe('image/png');
    const icon512 = icons.find(
      (icon: { sizes: string; purpose?: string }) =>
        icon.sizes === '512x512' && icon.purpose !== 'maskable'
    );
    expect(icon512?.type).toBe('image/png');
    const maskable512 = icons.find((icon: { purpose?: string }) => icon.purpose === 'maskable');
    expect(maskable512?.sizes).toBe('512x512');
  });

  it('configures web manifest metadata in app.json', () => {
    const appJsonPath = path.join(exampleDir, 'app.json');
    expect(fs.existsSync(appJsonPath)).toBe(true);

    const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf-8'));
    const webConfig = appJson?.expo?.web ?? {};

    expect(webConfig.bundler).toBe('metro');
    expect(webConfig.output).toBe('single');
    expect(webConfig.themeColor).toBe('#FF6B6B');
    expect(webConfig.backgroundColor).toBe('#151515');
    expect(webConfig.name).toBe('Ingrain: Behavioral Learning');
    expect(webConfig.shortName).toBe('Ingrain');
    expect(webConfig.favicon).toBe('./assets/favicon.png');
  });
});
