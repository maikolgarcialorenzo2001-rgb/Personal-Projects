export const environment = {
  production: false,
  // TMDB key is now set server-side via process.env.TMDB_API_KEY
  tmdbApiProxyUrl: '/api/tmdb',
  // Supabase credentials are resolved at runtime via env-config
  supabaseUrl: '',
  supabaseAnonKey: '',
};
