import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fixtureAdminOrigin, fixtureAdminSubject, makeAdminSession, stubAdminConfiguration } from '../tests/adminSessionFixture';
import { adminAuthOptions, isAdminAuthorized } from './admin';

const request = (session?: string, origin = fixtureAdminOrigin) => ({
  method: 'POST', headers: { origin, 'x-admin-secret': 'old-secret' },
  cookies: session ? { 'next-auth.session-token': session } : {},
});

describe('admin session guard', () => {
  beforeEach(stubAdminConfiguration);
  afterEach(() => vi.unstubAllEnvs());

  it('accepts a current session for the authorized Google subject', async () => {
    expect(await isAdminAuthorized(request(await makeAdminSession()))).toBe(true);
  });

  it('rejects invalid, expired, and foreign-account sessions', async () => {
    for (const session of ['invalid', await makeAdminSession('other-account'), await makeAdminSession(fixtureAdminSubject, Date.now() - 1)]) {
      expect(await isAdminAuthorized(request(session))).toBe(false);
    }
  });

  it('rejects foreign origins and the old shared secret', async () => {
    const session = await makeAdminSession();
    expect(await isAdminAuthorized(request(session, 'https://other.example'))).toBe(false);
    vi.stubEnv('ADMIN_SECRET', 'old-secret');
    expect(await isAdminAuthorized(request())).toBe(false);
  });

  it('only authorizes a verified Google-hosted email during initial setup', async () => {
    vi.stubEnv('GOOGLE_ADMIN_SUB', '');
    vi.stubEnv('GOOGLE_ADMIN_BOOTSTRAP_EMAIL', 'owner@gmail.com');
    const signIn = adminAuthOptions.callbacks!.signIn!;
    const attempt = {
      user: { id: fixtureAdminSubject },
      account: { provider: 'google', type: 'oauth' as const, providerAccountId: fixtureAdminSubject },
      profile: { sub: fixtureAdminSubject, email: 'owner@gmail.com', email_verified: true },
    };
    const unverified = { ...attempt.profile, email_verified: false };
    expect(await signIn(attempt)).toBe(true);
    expect(await signIn({ ...attempt, profile: unverified })).toBe(false);
    expect(await signIn({ ...attempt, profile: { ...attempt.profile, email: 'other@gmail.com' } })).toBe(false);
    vi.stubEnv('GOOGLE_ADMIN_SUB', 'different-subject');
    expect(await signIn(attempt)).toBe(false);
  });
});
