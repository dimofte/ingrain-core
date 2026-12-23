import fs from 'fs';
import path from 'path';

// The PWA files belong to the host app; the example is the reference.
const exampleDir = path.join(process.cwd(), '..', '..', 'example', 'app');

const readPngSize = (filePath: string) => {
  const buffer = fs.readFileSync(filePath);
  const signature = buffer.subarray(0, 8).toString('hex');
  if (signature !== '89504e470d0a1a0a') {
    throw new Error(`Not a PNG: ${filePath}`);
  }
  // Width/height are 32-bit big-endian at byte offsets 16-23 (IHDR chunk)
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  return { width, height };
};

describe('PWA assets', () => {
  const iconsDir = path.join(exampleDir, 'public', 'icons');
  const icon192 = path.join(iconsDir, 'icon-192.png');
  const icon512 = path.join(iconsDir, 'icon-512.png');
  const maskable512 = path.join(iconsDir, 'icon-512-maskable.png');
  const appleTouch = path.join(exampleDir, 'public', 'apple-touch-icon.png');

  it('creates the public/icons directory for PWA icons', () => {
    expect(fs.existsSync(iconsDir)).toBe(true);
    expect(fs.statSync(iconsDir).isDirectory()).toBe(true);
  });

  it('includes required PWA icon sizes', () => {
    expect(fs.existsSync(icon192)).toBe(true);
    expect(fs.existsSync(icon512)).toBe(true);
    expect(fs.existsSync(maskable512)).toBe(true);
    expect(fs.existsSync(appleTouch)).toBe(true);
  });

  it('ensures PNG dimensions match PWA requirements', () => {
    expect(readPngSize(icon192)).toEqual({ width: 192, height: 192 });
    expect(readPngSize(icon512)).toEqual({ width: 512, height: 512 });
    expect(readPngSize(maskable512)).toEqual({ width: 512, height: 512 });
    expect(readPngSize(appleTouch)).toEqual({ width: 180, height: 180 });
  });
});
