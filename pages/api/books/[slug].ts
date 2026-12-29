import type { NextApiRequest, NextApiResponse } from 'next';

import { getPostBySlug, getPostSlugs } from 'lib/api';
import markdownToHtml from 'lib/markdownToHtml';
import { getNotionBookByIsbn } from 'lib/notionBooks';

export default async function handler(req: NextApiRequest, res: NextApiResponse<{ content: string } | { error: string }>) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  res.setHeader('Cache-Control', 'no-store');
  const { slug } = req.query;
  if (typeof slug !== 'string') return res.status(404).json({ error: '找不到閱讀心得。' });

  try {
    // Keep the list's precedence when a local Markdown copy shares the same ISBN.
    const book = getPostSlugs('books').includes(`${slug}.md`)
      ? getPostBySlug('books', slug, ['content'])
      : await getNotionBookByIsbn(slug);
    const content = book?.content?.trim() ? await markdownToHtml(book.content) : '';
    if (!content.trim()) return res.status(404).json({ error: '找不到閱讀心得。' });

    return res.status(200).json({ content });
  } catch {
    return res.status(500).json({ error: '無法載入閱讀心得，請稍後再試。' });
  }
}
