import { describe, expect, it } from 'vitest';
import { renderOtpEmail } from '../src/auth/email.js';

describe('renderOtpEmail', () => {
  for (const intent of ['login', 'register'] as const) {
    it(`${intent}: branded Ingrain, never "eql", code in both parts`, () => {
      const { subject, html, text } = renderOtpEmail('398731', intent);
      expect(subject).toMatch(/^Your Ingrain sign-(in|up) code$/);
      for (const part of [subject, html, text]) expect(part.toLowerCase()).not.toContain('eql');
      expect(html).toContain('398731');
      expect(text).toContain('398731');
      expect(html).toContain('https://example.com');
      expect(text).toContain('example.com');
    });
  }
});
