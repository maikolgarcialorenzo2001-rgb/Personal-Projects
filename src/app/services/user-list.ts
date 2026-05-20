import { Injectable, signal, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import type { Profile } from '../models/user';

@Injectable({
  providedIn: 'root',
})
export class UserList {
  private supabase = inject(SupabaseService);

  users = signal<Profile[]>([]);

  constructor() {
    this.loadUsers();
  }

  private async loadUsers() {
    if (!this.supabase.isReady) return;

    const { data, error } = await this.supabase.client
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      this.users.set(data);
    }
  }

  async findUser(email: string) {
    // Con Supabase Auth, la validación la hace signIn, no nosotros.
    // Este método se mantiene para compatibilidad pero ya no se usa para auth.
    return this.users().find((u) => u.email === email);
  }

  async addUser(user: { id: string; name: string; lastName: string; email: string }) {
    const profile = await this.supabase.createProfile({
      id: user.id,
      name: user.name,
      lastName: user.lastName,
      email: user.email,
    });

    this.users.update((prev) => [profile, ...prev]);
    return profile;
  }
}
