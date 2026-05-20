import { Injectable, signal, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SupabaseService } from './supabase.service';
import type { Profile } from '../models/user';
import type { AuthResponse } from '@supabase/supabase-js';

@Injectable({
  providedIn: 'root',
})
export class LoginService {
  private supabase = inject(SupabaseService);
  private router = inject(Router);

  logedStatus = signal<boolean>(false);
  user = signal<Profile | null>(null);
  isLoading = signal<boolean>(true);
  recoveryMode = signal<boolean>(false);
  premiumStatus = signal<boolean>(false);
  showPremiumNotif = signal<boolean>(false);

  private _authInitialized = false;

  constructor() {
    // Browser-only init (no SSR)
    if (typeof window !== 'undefined') {
      this._init();
    }
  }

  private _init() {
    if (this._authInitialized) return;
    this._authInitialized = true;

    // Pre-warm: avoids cold start after inactivity
    this.supabase.warm();

    this.supabase.onAuthStateChange(async (event, session) => {
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        if (session?.user) {
          this.logedStatus.set(true);
          this.isLoading.set(false);
          // Reset loading guard so a new user's profile always loads
          this._profileLoading = false;
          // Profile in background — no await to avoid blocking the callback
          this._loadProfile(session.user.id);
        } else {
          this.isLoading.set(false);
        }
      } else if (event === 'PASSWORD_RECOVERY') {
        this.recoveryMode.set(true);
        this.isLoading.set(false);
      } else if (event === 'SIGNED_OUT') {
        // Clear any in-flight profile load so a new login isn't blocked
        this._profileLoading = false;
        this.user.set(null);
        this.logedStatus.set(false);
        this.recoveryMode.set(false);
        this.isLoading.set(false);
      }
    });
  }

  private _profileLoading = false;

  private async _loadProfile(userId: string) {
    // Prevents duplicate queries
    if (this._profileLoading) return;
    this._profileLoading = true;

    try {
      const profile = await this.supabase.getProfile(userId);
      this.user.set(profile);
    } catch {
      // Profile fetch failed — user can still navigate
      this.user.set(null);
    } finally {
      this._profileLoading = false;
    }
  }

  async signIn(email: string, password: string): Promise<AuthResponse> {
    const response = await this.supabase.signIn(email, password);
    // Set logedStatus explicitly, don't depend on listener timing
    if (!response.error) {
      this.logedStatus.set(true);
      this.isLoading.set(false);
    }
    return response;
  }

  async signUp(
    email: string,
    password: string,
    name: string,
    lastName: string,
  ): Promise<{ authResponse: AuthResponse; profile: Profile | null }> {
    const authResponse = await this.supabase.signUp(email, password);

    if (authResponse.error) {
      return { authResponse, profile: null };
    }

    if (authResponse.data?.user) {
      try {
        const profile = await this.supabase.createProfile({
          id: authResponse.data.user.id,
          name,
          lastName,
          email,
        });
        return { authResponse, profile };
      } catch {
        // Auth user created but profile failed
        return { authResponse, profile: null };
      }
    }

    return { authResponse, profile: null };
  }

  async resetPasswordForEmail(email: string): Promise<void> {
    const redirectTo = `${window.location.origin}/forgot-password`;
    await this.supabase.resetPasswordForEmail(email, redirectTo);
  }

  async updatePassword(newPassword: string): Promise<void> {
    await this.supabase.updatePassword(newPassword);
    this.recoveryMode.set(false);
  }

  // Exit recovery mode and redirect
  clearRecovery(): void {
    this.recoveryMode.set(false);
  }

  // TODO: Requires payment integration (Stripe/PayPal) before going live.
  // Currently a cosmetic toggle — does NOT process payments or validate subscriptions.
  togglePremium(): void {
    this.premiumStatus.update((v) => !v);
  }

  openPremiumNotif(): void {
    this.showPremiumNotif.set(true);
  }

  closePremiumNotif(): void {
    this.showPremiumNotif.set(false);
  }

  async deleteAccount(): Promise<void> {
    const session = await this.supabase.getSession();
    if (!session?.user) throw new Error('Not authenticated');

    // Delete auth user via RPC (also deletes profile)
    await this.supabase.deleteAccount();

    // Clear local state
    this.user.set(null);
    this.logedStatus.set(false);

    // Clear local session
    await this.supabase.signOut();

    // Navigate home
    this.router.navigate(['/']);
  }

  async signOut(): Promise<void> {
    await this.supabase.signOut();
    this.router.navigate(['/']);
  }

  async updateProfile(name: string, lastName: string): Promise<void> {
    const session = await this.supabase.getSession();
    if (!session?.user) throw new Error('Not authenticated');

    const email = session.user.email ?? '';
    const result = await this.supabase.upsertProfile({
      id: session.user.id,
      name,
      lastName,
      email,
    });
    this.user.set(result);
  }

  async refreshProfile(): Promise<void> {
    const session = await this.supabase.getSession();
    if (session?.user) {
      const profile = await this.supabase.getProfile(session.user.id);
      this.user.set(profile);
    }
  }

  // Useful for first render
  async checkSession(): Promise<void> {
    if (!this.isLoading()) return;

    try {
      const session = await this.supabase.getSession();
      if (session?.user) {
        this.logedStatus.set(true);
        this.isLoading.set(false);
        // Profile in background — no await
        this._loadProfile(session.user.id);
      } else {
        this.isLoading.set(false);
      }
    } catch {
      this.isLoading.set(false);
    }
  }
}
