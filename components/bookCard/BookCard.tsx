import { useState } from 'react';
import Image from 'next/image';
import { NotebookPen } from 'lucide-react';

export interface BookCardProps {
  title: string;
  author: string;
  coverImage?: string;
  onOpenNotes?: () => void;
  loading?: 'eager' | 'lazy';
}

const BookCard = ({
  title,
  author,
  coverImage,
  onOpenNotes,
  loading = 'lazy',
}: BookCardProps) => {
  const [loadedImage, setLoadedImage] = useState<string | null>(null);
  const isPublitCover = coverImage?.startsWith('https://media.publit.io/') || false;
  const cover = coverImage ? (
    <div className="relative w-full aspect-[11/15]">
      {loadedImage !== coverImage && <div className="absolute inset-0 skeleton" />}
      <Image
        className="w-[110px] h-[150px] max-h-[150px] transition-transform duration-200 group-hover:scale-105"
        src={isPublitCover ? `${coverImage}?w=164&h=164&fit=crop&auto=format` : coverImage}
        unoptimized={!isPublitCover}
        alt={title}
        height={150}
        width={110}
        loading={loading}
        onLoad={() => setLoadedImage(coverImage)}
      />
    </div>
  ) : (
    <div className="flex h-[150px] w-[110px] items-center justify-center bg-[#ece7df] px-2 text-center text-xs text-primary-content">
      No cover
    </div>
  );

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        disabled={!onOpenNotes}
        aria-haspopup={onOpenNotes ? 'dialog' : undefined}
        aria-label={onOpenNotes ? `Read notes for ${title}` : undefined}
        className="group relative mb-2 w-fit enabled:cursor-pointer disabled:pointer-events-none"
        onClick={onOpenNotes}
      >
        {cover}
        {onOpenNotes && (
          <div className="absolute top-0 -right-1 bg-[#ece7df] rounded-lg text-black p-1">
            <NotebookPen size={20} aria-hidden="true" />
          </div>
        )}
      </button>
      <div className="text-sm font-bold text-primary-content mb-1 text-center">{title}</div>
      <div className="text-sm text-primary-content">{author}</div>
    </div>
  );
};

export default BookCard;
