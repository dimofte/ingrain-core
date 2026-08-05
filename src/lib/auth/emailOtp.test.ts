import { classifyOtpError } from './emailOtp';

describe('classifyOtpError', () => {
  it('returns unknown for a null error', () => {
    expect(classifyOtpError(null)).toBe('unknown');
  });

  it('detects a disabled signup as a missing account', () => {
    expect(classifyOtpError({ message: 'Signups not allowed for otp' })).toBe('no_account');
  });

  it('detects an explicit 422 otp_disabled as a missing account', () => {
    expect(classifyOtpError({ message: 'otp_disabled', status: 422 })).toBe('no_account');
  });

  it('detects a 429 as rate limiting', () => {
    expect(classifyOtpError({ message: 'whatever', status: 429 })).toBe('rate_limited');
  });

  it("detects GoTrue's security-delay message as rate limiting", () => {
    expect(
      classifyOtpError({
        message: 'For security purposes, you can only request this after 51 seconds.',
      })
    ).toBe('rate_limited');
  });

  it('detects an expired or wrong code', () => {
    expect(classifyOtpError({ message: 'Token has expired or is invalid' })).toBe('invalid_code');
  });

  it('detects a captcha rejection', () => {
    expect(classifyOtpError({ message: 'captcha protection: request disallowed' })).toBe(
      'captcha_failed'
    );
  });

  it('falls back to unknown for unrecognised messages', () => {
    expect(classifyOtpError({ message: 'the database exploded' })).toBe('unknown');
  });

  it('is case insensitive', () => {
    expect(classifyOtpError({ message: 'SIGNUPS NOT ALLOWED FOR OTP' })).toBe('no_account');
  });
});

