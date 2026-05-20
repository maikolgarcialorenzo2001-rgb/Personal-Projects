import { Injectable, inject } from '@angular/core';
import { createClient, SupabaseClient, AuthResponse, Session } from '@supabase/supabase-js';
import { RUNTIME_ENV_CONFIG } from './env-config';
import type { Profile } from '../models/user';

@Injectable({
  providedIn: 'root',
})
export class SupabaseService {
  private _client: SupabaseClient | null = null;
  private runtimeEnv = inject(RUNTIME_ENV_CONFIG);

  get client(): SupabaseClient {
    if (!this._client) {
      const url = this.runtimeEnv.supabaseUrl;
      const key = this.runtimeEnv.supabaseAnonKey;
      if (!url || !key) {
        throw new Error(
          'Supabase no está configurado. Set RUNTIME_ENV_CONFIG supabaseUrl and supabaseAnonKey at bootstrap.'
        );
      }
      this._client = createClient(url, key, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
        },
      });
    }
    return this._client;
  }

  get isReady(): boolean {
    return !!(this.runtimeEnv.supabaseUrl && this.runtimeEnv.supabaseAnonKey);
  }

  async signUp(email: string, password: string): Promise<AuthResponse> {
    return this.client.auth.signUp({ email, password });
  }

  async signIn(email: string, password: string): Promise<AuthResponse> {
    return this.client.auth.signInWithPassword({ email, password });
  }

  async signOut(): Promise<void> {
    await this.client.auth.signOut();
  }

  async resetPasswordForEmail(email: string, redirectTo: string) {
    const { error } = await this.client.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    if (error) throw error;
  }

  async updatePassword(newPassword: string) {
    const { error } = await this.client.auth.updateUser({
      password: newPassword,
    });
    if (error) throw error;
  }

  async getSession() {
    const { data, error } = await this.client.auth.getSession();
    if (error) throw error;
    return data.session;
  }

  onAuthStateChange(callback: (event: string, session: Session | null) => void) {
    return this.client.auth.onAuthStateChange(callback);
  }

  /** Pre-warm to avoid cold starts on free tier */
  async warm(): Promise<void> {
    try {
      await this.client.auth.getSession();
    } catch {
      // Silent — warm-up only
    }
  }

  private _mapProfile(data: Record<string, unknown>): Profile {
    return {
      id: data['id'] as string,
      name: data['name'] as string,
      lastName: data['lastname'] as string,
      email: data['email'] as string,
      created_at: data['created_at'] as string,
    };
  }

  async createProfile(profile: Omit<Profile, 'created_at'>): Promise<Profile> {
    const { data, error } = await this.client
      .from('profiles')
      .insert({
        id: profile.id,
        name: profile.name,
        lastname: profile.lastName,
        email: profile.email,
      })
      .select()
      .single();

    if (error) throw error;
    return this._mapProfile(data);
  }

  async getProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await this.client
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) return null;
    return this._mapProfile(data);
  }

  async updateProfile(userId: string, updates: { name?: string; lastName?: string }): Promise<Profile | null> {
    const dbUpdates: Record<string, string> = {};
    if (updates.name !== undefined) dbUpdates['name'] = updates.name;
    if (updates.lastName !== undefined) dbUpdates['lastname'] = updates.lastName;

    const { data, error } = await this.client
      .from('profiles')
      .update(dbUpdates)
      .eq('id', userId)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data ? this._mapProfile(data) : null;
  }

  async deleteProfile(userId: string): Promise<void> {
    const { error } = await this.client
      .from('profiles')
      .delete()
      .eq('id', userId);

    if (error) throw error;
  }

  /**
   * Elimina la cuenta del usuario (perfil + auth.users) vía RPC.
   *
   * ⚠️ REQUERIDO: crear esta función en Supabase SQL Editor:
   *
   * CREATE OR REPLACE FUNCTION public.delete_my_account()
   * RETURNS void
   * LANGUAGE sql
   * SECURITY DEFINER
   * SET search_path = public
   * AS $$
   *   DELETE FROM public.profiles WHERE id = auth.uid();
   *   DELETE FROM auth.users WHERE id = auth.uid();
   * $$;
   */
  async deleteAccount(): Promise<void> {
    const { error } = await this.client.rpc('delete_my_account');
    if (error) throw error;
  }

  async upsertProfile(profile: Omit<Profile, 'created_at'>): Promise<Profile> {
    const { data, error } = await this.client
      .from('profiles')
      .upsert({
        id: profile.id,
        name: profile.name,
        lastname: profile.lastName,
        email: profile.email,
      }, { onConflict: 'id' })
      .select()
      .single();

    if (error) throw error;
    return this._mapProfile(data);
  }
}
