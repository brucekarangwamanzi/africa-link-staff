-- Add media support to collaboration posts
ALTER TABLE collaboration_posts
  ADD COLUMN IF NOT EXISTS media_paths TEXT[];

COMMENT ON COLUMN collaboration_posts.media_paths IS 'Array of paths to uploaded images/videos';
