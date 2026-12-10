import { useEffect } from 'react';
import { signOut } from 'next-auth/react';
import Link from 'next/link';
import { BookOpen, UtensilsCrossed } from 'lucide-react';

import SeoHeader from 'components/seoHeader';

import { requireAdminPage } from 'lib/admin';

export const getServerSideProps = requireAdminPage;
const buttonClass = 'btn !border-[#705c55] !bg-[#705c55] !text-white hover:!bg-[#5b4943] disabled:!border-[#d8cfca] disabled:!bg-[#d8cfca] disabled:!text-[#4a3c36]';

export default function Admin({ setupSubject }: { setupSubject: string | null }) {
  useEffect(() => { window.localStorage.removeItem('mynext-admin-secret'); }, []);

  return (
    <div className="mx-auto max-w-2xl pb-16">
      <SeoHeader title="內容管理" description="管理食譜、書籍與閱讀筆記" path="/admin" />
      <h1 className="mb-3 text-2xl font-normal text-primary-content">內容管理</h1>
      <p className="!mx-0 mb-6 text-sm text-primary-content">新增與編輯食譜、書籍及閱讀筆記。</p>
      <button type="button" className={`${buttonClass} mb-6`} onClick={() => void signOut({ callbackUrl: '/admin/login' })}>登出</button>
      {setupSubject && <p className="!mx-0 mb-6 text-sm">Google 帳號識別碼 <code>{setupSubject}</code>。將它設為 GOOGLE_ADMIN_SUB 後，即可移除初次設定用的電子郵件變數。</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link href="/admin/new-recipe" className="flex items-start gap-3 rounded-lg border border-[#d8d0c3] bg-white p-5 text-primary-content transition-colors hover:bg-[#faf6ef]">
          <UtensilsCrossed size={24} aria-hidden="true" className="mt-1 shrink-0" />
          <div><h2 className="mb-2 text-lg">管理食譜</h2><p className="!mx-0 text-sm text-primary-content">新增與編輯料理、烘焙食譜及份量換算。</p></div>
        </Link>
        <Link href="/admin/new-book" className="flex items-start gap-3 rounded-lg border border-[#d8d0c3] bg-white p-5 text-primary-content transition-colors hover:bg-[#faf6ef]">
          <BookOpen size={24} aria-hidden="true" className="mt-1 shrink-0" />
          <div><h2 className="mb-2 text-lg">管理書籍</h2><p className="!mx-0 text-sm text-primary-content">新增與編輯書籍資料、摘錄和閱讀筆記。</p></div>
        </Link>
      </div>
    </div>
  );
}
