import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SupabaseService, Profile } from './supabase.service';
import type { AuthResponse } from '@supabase/supabase-js';

@Injectable({
  providedIn: 'root',
})
export class LoginService {
  /** Signals reactivos para los componentes */
  logedStatus = signal<boolean>(false);
  user = signal<Profile | null>(null);
  isLoading = signal<boolean>(true);
  recoveryMode = signal<boolean>(false);
  premiumStatus = signal<boolean>(false);
  showPremiumNotif = signal<boolean>(false);

  private _authInitialized = false;

  constructor(
    private supabase: SupabaseService,
    private router: Router,
  ) {
    // Solo inicializamos desde el navegador (no SSR)
    if (typeof window !== 'undefined') {
      this._init();
    }
  }

  private _init() {
    if (this._authInitialized) return;
    this._authInitialized = true;

    // Pre-warm: evita cold start en el primer login después de inactividad
    this.supabase.warm();

    // Escuchamos cambios de autenticación en tiempo real
    this.supabase.onAuthStateChange(async (event, session) => {
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        if (session?.user) {
          // Marcamos como logueado INMEDIATAMENTE
          this.logedStatus.set(true);
          this.isLoading.set(false);
          // Perfil en background — SIN AWAIT para no bloquear el callback
          this._loadProfile(session.user.id);
        } else {
          this.isLoading.set(false);
        }
      } else if (event === 'PASSWORD_RECOVERY') {
        // El usuario clickeó el link de recovery en el email
        this.recoveryMode.set(true);
        this.isLoading.set(false);
      } else if (event === 'SIGNED_OUT') {
        this.user.set(null);
        this.logedStatus.set(false);
        this.recoveryMode.set(false);
        this.isLoading.set(false);
      }
    });
  }

  private _profileLoading = false;

  /** Fetch del perfil en background — no espera, no duplica */
  private async _loadProfile(userId: string) {
    // Evita queries duplicadas
    if (this._profileLoading) return;
    this._profileLoading = true;

    try {
      const profile = await this.supabase.getProfile(userId);
      this.user.set(profile);
    } catch {
      // Si falla el perfil, el usuario igual puede navegar
      this.user.set(null);
    } finally {
      this._profileLoading = false;
    }
  }

  // ── Auth Methods ──

  async signIn(email: string, password: string): Promise<AuthResponse> {
    const response = await this.supabase.signIn(email, password);
    // Seteamos logedStatus explícitamente, sin depender del timing del listener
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
        // El usuario se creó en auth pero falló el perfil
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

  /** Sale del modo recovery y redirige */
  clearRecovery(): void {
    this.recoveryMode.set(false);
  }

  /** Simula activación/desactivación de Premium */
  togglePremium(): void {
    this.premiumStatus.update((v) => !v);
  }

  /** Abre/cierra la notificación de Premium */
  openPremiumNotif(): void {
    this.showPremiumNotif.set(true);
  }

  closePremiumNotif(): void {
    this.showPremiumNotif.set(false);
  }

  async deleteAccount(): Promise<void> {
    const session = await this.supabase.getSession();
    if (!session?.user) throw new Error('Not authenticated');

    // 1. Borrar auth user vía RPC (el RPC también borra el perfil)
    await this.supabase.deleteAccount();

    // 2. Si llegó hasta acá, el usuario se eliminó. Limpiamos estado
    this.user.set(null);
    this.logedStatus.set(false);

    // 3. SignOut para limpiar la sesión local
    await this.supabase.signOut();

    // 4. Navegar al home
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

  /** Verifica si hay una sesión activa (útil para el primer render) */
  async checkSession(): Promise<void> {
    if (!this.isLoading()) return;

    try {
      const session = await this.supabase.getSession();
      if (session?.user) {
        this.logedStatus.set(true);
        this.isLoading.set(false);
        // Perfil en background SIN AWAIT — no bloquea la navegación
        this._loadProfile(session.user.id);
      } else {
        this.isLoading.set(false);
      }
    } catch {
      this.isLoading.set(false);
    }
  }
}
