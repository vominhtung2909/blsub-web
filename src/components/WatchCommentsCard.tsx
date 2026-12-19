import React from 'react';
import { CommentSection } from './CommentSection';

interface WatchCommentsCardProps {
  movieSlug: string;
  episodeKey?: string;
  episodeLabel: string;
}

export const WatchCommentsCard: React.FC<WatchCommentsCardProps> = ({
  movieSlug,
  episodeLabel,
}) => {
  return (
    <CommentSection
      contentType="movie"
      itemSlug={movieSlug}
      chapterSlug=""
      episodeLabel={episodeLabel}
    />
  );
};
