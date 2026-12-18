import { describe, expect, it } from 'vitest';
import { AUTH_CALLBACK_PATH, getAuthRedirectTarget } from '@/lib/auth-flow';

const loc = (url: string): Location => new URL(url) as unknown as Location;

describe('getAuthRedirectTarget', () => {
  it('leaves plain routes alone', () => {
    expect(getAuthRedirectTarget(loc('https://app.example.com/login'))).toBeNull();
    expect(getAuthRedirectTarget(loc('https://app.example.com/'))).toBeNull();
  });

  it('routes OAuth PKCE callbacks to /auth/callback before React mounts', () => {
    expect(getAuthRedirectTarget(loc('https://app.example.com/?code=abc123'))).toBe(AUTH_CALLBACK_PATH);
    expect(getAuthRedirectTarget(loc(`${'https://app.example.com'}${AUTH_CALLBACK_PATH}?code=abc123`))).toBe(AUTH_CALLBACK_PATH);
  });

  it('routes OAuth errors to /auth/callback so the user sees the reason', () => {
    expect(getAuthRedirectTarget(loc('https://app.example.com/?error=access_denied&error_description=domain'))).toBe(AUTH_CALLBACK_PATH);
  });

  it('routes invite / recovery tokens to the page that consumes them', () => {
    expect(getAuthRedirectTarget(loc('https://app.example.com/?type=invite&token_hash=xyz'))).toBe('/set-password');
    expect(getAuthRedirectTarget(loc('https://app.example.com/?type=recovery&token_hash=xyz'))).toBe('/reset-password');
    expect(getAuthRedirectTarget(loc('https://app.example.com/reset-password#access_token=a&refresh_token=b'))).toBe('/reset-password');
  });
});
