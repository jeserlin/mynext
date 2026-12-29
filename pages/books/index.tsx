import type { GetStaticProps, InferGetStaticPropsType } from 'next';
import { LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import BookCard from 'components/bookCard';
import Modal from 'components/modal';
import SeoHeader from 'components/seoHeader';
import { getPostsByFolder } from 'lib/api';
import { getNotionBooks } from 'lib/notionBooks';
import type { BookPost, BookSummary } from 'types/book';

const All = 'All';

interface BooksProps {
  years: Array<string | number>;
  posts: BookSummary[];
}

interface SelectedNotes {
  title: string;
  content?: string;
  error?: string;
}

const Books = ({ years, posts }: InferGetStaticPropsType<typeof getStaticProps>) => {
  const [selectedYear, setSelectedYear] = useState<string | number>(All);
  const [selectedNotes, setSelectedNotes] = useState<SelectedNotes | null>(null);
  const notesRequest = useRef<AbortController | null>(null);

  useEffect(() => () => notesRequest.current?.abort(), []);

  const openNotes = async ({ slug, title }: BookSummary) => {
    notesRequest.current?.abort();
    const request = new AbortController();
    notesRequest.current = request;
    setSelectedNotes({ title });

    try {
      const response = await fetch(`/api/books/${encodeURIComponent(slug)}`, { signal: request.signal });
      if (response.status === 404) {
        if (!request.signal.aborted) setSelectedNotes({ title, error: '找不到閱讀心得。' });
        return;
      }
      if (!response.ok) throw new Error('Book notes request failed');
      const { content } = await response.json() as { content: string };
      if (!request.signal.aborted) setSelectedNotes({ title, content });
    } catch {
      if (!request.signal.aborted) setSelectedNotes({ title, error: '無法載入閱讀心得，請關閉後再試一次。' });
    }
  };

  const closeNotes = () => {
    notesRequest.current?.abort();
    setSelectedNotes(null);
  };

  const filteredPosts = selectedYear === All
    ? posts
    : posts.filter(({ date }) => new Date(date).getFullYear() === selectedYear);

  return (
    <div>
      <SeoHeader
        title="Books"
        description="All about books"
      />
      <h1 className="mb-4 font-normal text-2xl leading-tight text-[#3d2a20] sm:text-3xl">Books</h1>
      <div className="flex flex-nowrap gap-2 mb-6 overflow-x-auto overflow-y-hidden scrollbar-none" style={{ scrollbarWidth: 'none' }}>
        {years.map((year) => (
          <button
            type="button"
            key={year}
            aria-pressed={selectedYear === year}
            className={`btn btn-sm btn-secondary shrink-0 rounded-lg hover:!text-white ${selectedYear === year
              ? 'text-white'
              : 'btn-outline'
            }`}
            onClick={() => setSelectedYear(year)}
          >
            {year}
          </button>
        ))}
      </div>
      <div className="text-sm text-primary-content mb-4">{`Total: ${filteredPosts.length}`}</div>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
        {filteredPosts.map((book, index) => (
          <BookCard
            key={book.slug}
            title={book.title}
            author={book.author}
            coverImage={book.coverImage}
            onOpenNotes={book.hasNotes ? () => { void openNotes(book); } : undefined}
            loading={index === 0 ? 'eager' : 'lazy'}
          />
        ))}
      </div>
      <Modal
        open={selectedNotes !== null}
        title={selectedNotes?.title}
        content={selectedNotes?.content}
        onClose={closeNotes}
      >
        {selectedNotes?.error && <p role="alert">{selectedNotes.error}</p>}
        {selectedNotes && !selectedNotes.error && !selectedNotes.content && (
          <div className="flex justify-center" role="status" aria-label="正在載入閱讀心得">
            <LoaderCircle className="size-5 motion-safe:animate-spin" aria-hidden="true" />
          </div>
        )}
      </Modal>
    </div>
  );
};

export const getStaticProps: GetStaticProps<BooksProps> = async () => {
  const markdownPosts = getPostsByFolder({
    folder: 'books',
    fields: ['slug', 'title', 'coverImage', 'author', 'date', 'content'],
  }) as BookPost[];
  const notionPosts = await getNotionBooks();
  const existingIsbns = new Set(markdownPosts.map((post) => post.slug));
  const sortedPosts = [...markdownPosts, ...notionPosts.filter((post) => !existingIsbns.has(post.slug))]
    .sort((a, b) => b.date.localeCompare(a.date));
  const posts: BookSummary[] = sortedPosts.map(({ slug, title, author, date, coverImage, content }) => ({
    slug,
    title,
    author,
    date,
    coverImage: coverImage ?? '',
    hasNotes: Boolean(content?.trim()),
  }));

  const years = [
    All,
    ...new Set(posts.map(({ date }) => new Date(date).getFullYear())),
  ];

  return {
    props: {
      years,
      posts,
    },
    revalidate: 60,
  };
};

export default Books;
