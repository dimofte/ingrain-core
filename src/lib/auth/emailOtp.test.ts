import { classifyOtpError } from './emailOtp';

describe('classifyOtpError', () => {
  it('returns unknown for a null error', () => {
    expect(classifyOtpError(null)).toBe('unknown');
  });

  it('maps a 404 NO_ACCOUNT to a missing account', () => {
    expect(classifyOtpError({ code: 'NO_ACCOUNT', status: 404 })).toBe('no_account');
  });

  it('maps a 429 to rate limiting', () => {
    expect(classifyOtpError({ status: 429 })).toBe('rate_limited');
  });

  it('maps a wrong code to invalid_code', () => {
    expect(classifyOtpError({ code: 'INVALID_OTP' })).toBe('invalid_code');
  });

  it('maps an expired code to invalid_code', () => {
    expect(classifyOtpError({ code: 'OTP_EXPIRED' })).toBe('invalid_code');
  });

  it('maps too many verify attempts to invalid_code', () => {
    expect(classifyOtpError({ code: 'TOO_MANY_ATTEMPTS' })).toBe('invalid_code');
  });

  it('maps a captcha rejection by message', () => {
    expect(classifyOtpError({ message: 'Captcha verification failed', status: 403 })).toBe(
      'captcha_failed'
    );
  });

  it('maps a missing captcha response by code', () => {
    expect(classifyOtpError({ code: 'MISSING_RESPONSE', status: 400 })).toBe('captcha_failed');
  });

  it('falls back to unknown for unrecognised errors', () => {
    expect(
      classifyOtpError({ code: 'INTERNAL', message: 'the database exploded', status: 500 })
    ).toBe('unknown');
  });
});
