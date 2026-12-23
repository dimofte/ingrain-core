import fs from 'fs';
import path from 'path';

// The PWA files belong to the host app; the example is the reference.
const exampleDir = path.join(process.cwd(), '..', '..', 'example', 'app');

describe('PWA build configuration', () => {
  const packageJsonPath = path.join(exampleDir, 'package.json');
  const injectScriptPath = path.join(process.cwd(), 'web', 'inject-pwa-tags.js');

  it('includes build:web script in package.json', () => {
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
    expect(packageJson.scripts['build:web']).toBeDefined();
    expect(packageJson.scripts['build:web']).toContain('expo export');
    expect(packageJson.scripts['build:web']).toContain('ingrain-web-postbuild');
  });

  it('has post-build script to inject PWA tags', () => {
    expect(fs.existsSync(injectScriptPath)).toBe(true);
    const content = fs.readFileSync(injectScriptPath, 'utf-8');

    expect(content).toContain('rel="manifest"');
    expect(content).toContain('apple-touch-icon');
    expect(content).toContain('apple-mobile-web-app-capable');
  });
});
