import type { NextApiRequest, NextApiResponse } from 'next';
import NextAuth from 'next-auth';

import { adminAuthConfigured, adminAuthOptions } from 'lib/admin';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!adminAuthConfigured()) return res.status(503).json({ error: 'Google 登入尚未設定。' });
  return NextAuth(req, res, adminAuthOptions);
}
