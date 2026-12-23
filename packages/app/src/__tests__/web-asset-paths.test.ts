import fs from 'fs';
import os from 'os';
import path from 'path';

// The PWA files belong to the host app; the example is the reference.
const exampleDir = path.join(process.cwd(), '..', '..', 'example', 'app');

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { rewriteLocation } = require('../../web/metro-asset-paths-plugin');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { findProblems } = require('../../web/check-web-dist');

/**
 * Cloudflare Pages does not upload `node_modules` folders. Exported web assets must
 * therefore never live under such a path, or the SPA fallback serves index.html instead.
 */
describe('metro asset paths plugin', () => {
  it('renames node_modules and dot folders in export paths', () => {
    expect(
      rewriteLocation(
        '/assets?export_path=/assets/node_modules/.pnpm/@expo-google-fonts+inter@0.4.2/node_modules/@expo-google-fonts/inter/400Regular'
      )
    ).toBe(
      '/assets?export_path=/assets/nm/pnpm/@expo-google-fonts+inter@0.4.2/nm/@expo-google-fonts/inter/400Regular'
    );
  });

  it('leaves app assets and `../` segments unchanged', () => {
    expect(rewriteLocation('/assets?export_path=/assets/src/assets/images')).toBe(
      '/assets?export_path=/assets/src/assets/images'
    );
    expect(rewriteLocation('/assets?export_path=/assets/../shared')).toBe(
      '/assets?export_path=/assets/../shared'
    );
  });

  it('leaves dev-server paths unchanged (they map back to files on disk)', () => {
    const dev = '/assets/?unstable_path=./node_modules/.pnpm/x/node_modules/y';
    expect(rewriteLocation(dev)).toBe(dev);
  });

  it('is registered in metro.config.js', () => {
    const metroConfig = fs.readFileSync(path.join(process.cwd(), 'metro.js'), 'utf8');
    expect(metroConfig).toContain('metro-asset-paths-plugin.js');
  });
});

describe('check-web-dist', () => {
  function makeDist(files: Record<string, string>) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dist-'));
    for (const [rel, content] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      fs.writeFileSync(path.join(dir, rel), content);
    }
    return dir;
  }

  it('passes when every referenced asset exists at a deployable path', () => {
    const dist = makeDist({
      'index.html': '<script src="/_expo/static/js/web/entry.js"></script>',
      '_expo/static/js/web/entry.js': 'a="/assets/nm/pnpm/pkg/font.abc.ttf"',
      'assets/nm/pnpm/pkg/font.abc.ttf': 'x',
    });
    expect(findProblems(dist)).toEqual([]);
  });

  it('fails on node_modules or dot folders, and on missing referenced assets', () => {
    const dist = makeDist({
      '_expo/static/js/web/entry.js':
        'a="/assets/node_modules/.pnpm/pkg/font.ttf";b="/assets/gone.png"',
      'assets/node_modules/.pnpm/pkg/font.ttf': 'x',
    });
    const problems = findProblems(dist).join('\n');
    expect(problems).toContain('node_modules folder');
    expect(problems).toContain('missing file: /assets/gone.png');
  });

  it('build:web runs the check', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(exampleDir, 'package.json'), 'utf8'));
    expect(pkg.scripts['build:web']).toContain('ingrain-web-postbuild');
    const postbuild = fs.readFileSync(path.join(process.cwd(), 'web', 'postbuild.js'), 'utf8');
    expect(postbuild).toContain('check-web-dist.js');
  });
});
