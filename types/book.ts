import type { PostSummary } from 'types/post';

export interface BookPost extends PostSummary {
  author: string;
  content?: string;
  date: string;
}

export type BookSummary = Pick<BookPost, 'slug' | 'title' | 'author' | 'date' | 'coverImage'> & {
  hasNotes: boolean;
};
