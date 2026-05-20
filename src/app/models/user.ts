/** User model for form inputs and profile management */
export interface User {
  name: string;
  lastName?: string;
  email: string;
}

/** Profile as stored in Supabase — moved from supabase.service.ts */
export interface Profile {
  id: string;
  name: string;
  lastName: string;
  email: string;
  created_at: string;
}
