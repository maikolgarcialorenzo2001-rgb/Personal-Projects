CREATE TABLE IF NOT EXISTS user_playlists (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  movie_id INTEGER NOT NULL,
  media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'tv')),
  title TEXT NOT NULL,
  poster_path TEXT,
  vote_average REAL NOT NULL DEFAULT 0,
  release_date TEXT,
  first_air_date TEXT,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, movie_id, media_type)
);

CREATE INDEX idx_user_playlists_user_id ON user_playlists(user_id);
CREATE INDEX idx_user_playlists_added_at ON user_playlists(added_at DESC);

ALTER TABLE user_playlists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own playlist"
  ON user_playlists FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own playlist"
  ON user_playlists FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own playlist"
  ON user_playlists FOR DELETE
  USING (auth.uid() = user_id);
