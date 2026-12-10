import type { GetServerSideProps, NextApiRequest } from 'next';
import type { NextAuthOptions } from 'next-auth';
import { getToken } from 'next-auth/jwt';
import GoogleProvider from 'next-auth/providers/google';

const maxAge = 8 * 60 * 60;
const bootstrapEmail = () => process.env.GOOGLE_ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();

export const adminAuthConfigured = () => Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  && (process.env.GOOGLE_ADMIN_SUB || bootstrapEmail())
  && process.env.NEXTAUTH_SECRET && process.env.NEXTAUTH_URL,
);

export const adminAuthOptions: NextAuthOptions = {
  providers: [GoogleProvider({
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    authorization: { params: { scope: 'openid email' } },
    checks: ['pkce', 'state', 'nonce'],
  })],
  pages: { signIn: '/admin/login', error: '/admin/login' },
  session: { strategy: 'jwt', maxAge },
  jwt: { maxAge },
  callbacks: {
    async signIn({ account, profile }) {
      if (!adminAuthConfigured() || account?.provider !== 'google' || !profile?.sub) return false;
      if (process.env.GOOGLE_ADMIN_SUB) return profile.sub === process.env.GOOGLE_ADMIN_SUB;

      const google = profile as typeof profile & { email_verified?: boolean; hd?: string };
      const email = google.email?.toLowerCase();
      return google.email_verified === true && Boolean(email && email === bootstrapEmail()
        && (email.endsWith('@gmail.com') || google.hd));
    },
    async jwt({ token, account }) {
      if (account?.provider === 'google') {
        token.adminGoogleSubject = account.providerAccountId;
        token.adminGoogleEmail = token.email?.toLowerCase();
        token.adminExpiresAt = Date.now() + maxAge * 1000;
      }
      return token;
    },
  },
};

export const getAdminSubject = async (req: Pick<NextApiRequest, 'cookies' | 'headers'>) => {
  if (!adminAuthConfigured()) return null;

  const token = await getToken({
    // The JWT helper accepts the request shape but only reads these fields.
    req: { cookies: req.cookies, headers: { cookie: req.headers.cookie } } as NextApiRequest,
    secret: process.env.NEXTAUTH_SECRET,
  });
  if (typeof token?.adminGoogleSubject !== 'string' || typeof token.adminExpiresAt !== 'number'
    || token.adminExpiresAt <= Date.now()) return null;
  const subject = process.env.GOOGLE_ADMIN_SUB;
  const allowed = subject ? token.adminGoogleSubject === subject : token.adminGoogleEmail === bootstrapEmail();
  return allowed ? token.adminGoogleSubject : null;
};

export const hasAdminSession = async (req: Pick<NextApiRequest, 'cookies' | 'headers'>) => Boolean(await getAdminSubject(req));

export const isAdminAuthorized = async (req: Pick<NextApiRequest, 'cookies' | 'headers' | 'method'>) => {
  if (req.method !== 'GET') {
    const origin = process.env.NEXTAUTH_URL;
    if (!origin || req.headers.origin !== new URL(origin).origin) return false;
  }
  return hasAdminSession(req);
};

export const requireAdminPage: GetServerSideProps<{ setupSubject: string | null }> = async ({ req, res }) => {
  res.setHeader('Cache-Control', 'private, no-store');
  const subject = await getAdminSubject(req);
  return subject
    ? { props: { setupSubject: process.env.GOOGLE_ADMIN_SUB ? null : subject } }
    : { redirect: { destination: '/admin/login', permanent: false } };
};
