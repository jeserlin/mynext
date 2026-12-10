import type { GetServerSideProps } from 'next';
import { signIn } from 'next-auth/react';

import SeoHeader from 'components/seoHeader';
import { adminAuthConfigured, hasAdminSession } from 'lib/admin';

interface LoginProps {
  configured: boolean;
  signInFailed: boolean;
}

export default function Login({ configured, signInFailed }: LoginProps) {
  return (
    <main className="mx-auto max-w-md pb-16 text-center text-primary-content">
      <SeoHeader title="管理登入" description="網站管理登入" path="/admin/login" />
      <h1 className="mb-4 text-2xl">管理登入</h1>
      {configured ? (
        <button type="button" className="btn btn-primary" onClick={() => void signIn('google', { callbackUrl: '/admin' })}>
          使用 Google 帳號登入
        </button>
      ) : <p>Google 登入尚未設定。</p>}
      {signInFailed && <p role="alert" className="mt-4">登入失敗，請使用已授權的 Google 帳號再試一次。</p>}
    </main>
  );
}

export const getServerSideProps: GetServerSideProps<LoginProps> = async ({ req, res, query }) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (await hasAdminSession(req)) return { redirect: { destination: '/admin', permanent: false } };
  return { props: { configured: adminAuthConfigured(), signInFailed: Boolean(query.error) } };
};
