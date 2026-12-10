import { encode } from 'next-auth/jwt';
import { vi } from 'vitest';

export const fixtureAdminOrigin = 'http://localhost:3000';
export const fixtureAdminSubject = 'test-admin';
export const fixtureAdminSecret = 'test-only-nextauth-secret';

export const stubAdminConfiguration = () => {
  vi.stubEnv('GOOGLE_CLIENT_ID', 'test-client');
  vi.stubEnv('GOOGLE_CLIENT_SECRET', 'test-client-secret');
  vi.stubEnv('GOOGLE_ADMIN_SUB', fixtureAdminSubject);
  vi.stubEnv('GOOGLE_ADMIN_BOOTSTRAP_EMAIL', '');
  vi.stubEnv('NEXTAUTH_URL', fixtureAdminOrigin);
  vi.stubEnv('NEXTAUTH_SECRET', fixtureAdminSecret);
};

export const makeAdminSession = (subject = fixtureAdminSubject, expiresAt = Date.now() + 60_000) => encode({
  secret: fixtureAdminSecret,
  token: { adminGoogleSubject: subject, adminExpiresAt: expiresAt },
});
