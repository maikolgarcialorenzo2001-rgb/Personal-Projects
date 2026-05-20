import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { LoginService } from './login-service';
import { SupabaseService } from './supabase.service';
import { RUNTIME_ENV_CONFIG } from './env-config';

describe('LoginService', () => {
  let service: LoginService;
  let supabase: SupabaseService;
  let router: Router;

  const mockRouter = {
    navigate: vi.fn(),
  };

  const mockSupabase = {
    warm: vi.fn().mockResolvedValue(undefined),
    onAuthStateChange: vi.fn(),
    signIn: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn().mockResolvedValue(undefined),
    getProfile: vi.fn(),
    createProfile: vi.fn(),
    upsertProfile: vi.fn(),
    deleteAccount: vi.fn(),
    getSession: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updatePassword: vi.fn(),
    isReady: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockSupabase.onAuthStateChange.mockReturnValue({
      subscription: { unsubscribe: vi.fn() },
    });

    TestBed.configureTestingModule({
      providers: [
        { provide: RUNTIME_ENV_CONFIG, useValue: { supabaseUrl: 'https://test.supabase.co', supabaseAnonKey: 'test-key' } },
        { provide: SupabaseService, useValue: mockSupabase },
        { provide: Router, useValue: mockRouter },
      ],
    });

    service = TestBed.inject(LoginService);
    supabase = TestBed.inject(SupabaseService);
    router = TestBed.inject(Router);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('initial state', () => {
    it('should start with logged out state', () => {
      expect(service.logedStatus()).toBe(false);
      expect(service.user()).toBeNull();
      expect(service.isLoading()).toBe(true);
      expect(service.premiumStatus()).toBe(false);
      expect(service.recoveryMode()).toBe(false);
      expect(service.showPremiumNotif()).toBe(false);
    });
  });

  describe('signIn', () => {
    it('should set logedStatus to true on successful sign in', async () => {
      mockSupabase.signIn.mockResolvedValue({
        data: { user: { id: 'user-1' } },
        error: null,
      });

      const result = await service.signIn('test@test.com', 'password');

      expect(result.error).toBeNull();
      expect(service.logedStatus()).toBe(true);
      expect(service.isLoading()).toBe(false);
      expect(mockSupabase.signIn).toHaveBeenCalledWith('test@test.com', 'password');
    });

    it('should not set logedStatus on failed sign in', async () => {
      mockSupabase.signIn.mockResolvedValue({
        data: { user: null },
        error: { message: 'Invalid credentials', status: 400 },
      });

      const result = await service.signIn('test@test.com', 'wrong');

      expect(result.error).toBeTruthy();
      expect(service.logedStatus()).toBe(false);
    });
  });

  describe('signUp', () => {
    it('should create auth user and profile on successful sign up', async () => {
      mockSupabase.signUp.mockResolvedValue({
        data: { user: { id: 'new-user-1' } },
        error: null,
      });
      mockSupabase.createProfile.mockResolvedValue({
        id: 'new-user-1',
        name: 'John',
        lastName: 'Doe',
        email: 'john@test.com',
        created_at: '2024-01-01',
      });

      const result = await service.signUp('john@test.com', 'password', 'John', 'Doe');

      expect(result.authResponse.error).toBeNull();
      expect(result.profile).toBeTruthy();
      expect(result.profile?.name).toBe('John');
      expect(mockSupabase.createProfile).toHaveBeenCalledWith({
        id: 'new-user-1',
        name: 'John',
        lastName: 'Doe',
        email: 'john@test.com',
      });
    });

    it('should return null profile when auth fails', async () => {
      mockSupabase.signUp.mockResolvedValue({
        data: { user: null },
        error: { message: 'Email already registered', status: 400 },
      });

      const result = await service.signUp('dup@test.com', 'password', 'Dup', 'User');

      expect(result.authResponse.error).toBeTruthy();
      expect(result.profile).toBeNull();
      expect(mockSupabase.createProfile).not.toHaveBeenCalled();
    });

    it('should return null profile when profile creation fails', async () => {
      mockSupabase.signUp.mockResolvedValue({
        data: { user: { id: 'user-1' } },
        error: null,
      });
      mockSupabase.createProfile.mockRejectedValue(new Error('DB error'));

      const result = await service.signUp('user@test.com', 'password', 'Test', 'User');

      expect(result.authResponse.error).toBeNull();
      expect(result.profile).toBeNull();
    });
  });

  describe('signOut', () => {
    it('should call Supabase signOut and navigate home', async () => {
      await service.signOut();

      expect(mockSupabase.signOut).toHaveBeenCalled();
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
    });
  });

  describe('deleteAccount', () => {
    it('should delete account, clear state, and navigate home', async () => {
      mockSupabase.getSession.mockResolvedValue({ user: { id: 'user-1' } });
      mockSupabase.deleteAccount.mockResolvedValue(undefined);
      mockSupabase.signOut.mockResolvedValue(undefined);

      service.user.set({ id: 'user-1', name: 'Test', lastName: 'User', email: 't@t.com', created_at: '' });
      service.logedStatus.set(true);

      await service.deleteAccount();

      expect(mockSupabase.deleteAccount).toHaveBeenCalled();
      expect(mockSupabase.signOut).toHaveBeenCalled();
      expect(service.user()).toBeNull();
      expect(service.logedStatus()).toBe(false);
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
    });

    it('should throw when not authenticated', async () => {
      mockSupabase.getSession.mockResolvedValue(null);

      await expect(service.deleteAccount()).rejects.toThrow('Not authenticated');
    });
  });

  describe('premium toggle', () => {
    it('should toggle premium status', () => {
      expect(service.premiumStatus()).toBe(false);
      service.togglePremium();
      expect(service.premiumStatus()).toBe(true);
      service.togglePremium();
      expect(service.premiumStatus()).toBe(false);
    });
  });

  describe('premium notification', () => {
    it('should open and close premium notification', () => {
      expect(service.showPremiumNotif()).toBe(false);
      service.openPremiumNotif();
      expect(service.showPremiumNotif()).toBe(true);
      service.closePremiumNotif();
      expect(service.showPremiumNotif()).toBe(false);
    });
  });

  describe('recovery mode', () => {
    it('should clear recovery mode', () => {
      service.recoveryMode.set(true);
      service.clearRecovery();
      expect(service.recoveryMode()).toBe(false);
    });
  });

  describe('updateProfile', () => {
    it('should update profile and set user signal', async () => {
      const updatedProfile = {
        id: 'user-1',
        name: 'Updated',
        lastName: 'Name',
        email: 'test@test.com',
        created_at: '2024-01-01',
      };
      mockSupabase.getSession.mockResolvedValue({ user: { id: 'user-1', email: 'test@test.com' } });
      mockSupabase.upsertProfile.mockResolvedValue(updatedProfile);

      await service.updateProfile('Updated', 'Name');

      expect(mockSupabase.upsertProfile).toHaveBeenCalledWith({
        id: 'user-1',
        name: 'Updated',
        lastName: 'Name',
        email: 'test@test.com',
      });
      expect(service.user()).toEqual(updatedProfile);
    });

    it('should throw when not authenticated', async () => {
      mockSupabase.getSession.mockResolvedValue(null);

      await expect(service.updateProfile('Name', 'Last')).rejects.toThrow('Not authenticated');
    });
  });

  describe('refreshProfile', () => {
    it('should refresh profile from Supabase', async () => {
      const profile = {
        id: 'user-1',
        name: 'Fresh',
        lastName: 'Profile',
        email: 'test@test.com',
        created_at: '2024-01-01',
      };
      mockSupabase.getSession.mockResolvedValue({ user: { id: 'user-1' } });
      mockSupabase.getProfile.mockResolvedValue(profile);

      await service.refreshProfile();

      expect(service.user()).toEqual(profile);
    });

    it('should do nothing when no session', async () => {
      mockSupabase.getSession.mockResolvedValue(null);
      mockSupabase.getProfile.mockResolvedValue(null);

      await service.refreshProfile();

      expect(mockSupabase.getProfile).not.toHaveBeenCalled();
    });
  });

  describe('resetPasswordForEmail', () => {
    it('should call Supabase reset with redirect URL', async () => {
      mockSupabase.resetPasswordForEmail.mockResolvedValue(undefined);

      await service.resetPasswordForEmail('test@test.com');

      expect(mockSupabase.resetPasswordForEmail).toHaveBeenCalledWith(
        'test@test.com',
        expect.stringContaining('/forgot-password'),
      );
    });
  });

  describe('updatePassword', () => {
    it('should update password and exit recovery mode', async () => {
      mockSupabase.updatePassword.mockResolvedValue(undefined);
      service.recoveryMode.set(true);

      await service.updatePassword('newPassword123');

      expect(mockSupabase.updatePassword).toHaveBeenCalledWith('newPassword123');
      expect(service.recoveryMode()).toBe(false);
    });
  });

  describe('checkSession', () => {
    it('should do nothing when not loading', async () => {
      service.isLoading.set(false);
      await service.checkSession();
      expect(mockSupabase.getSession).not.toHaveBeenCalled();
    });

    it('should set logedStatus when session exists', async () => {
      mockSupabase.getSession.mockResolvedValue({ user: { id: 'user-1' } });

      await service.checkSession();

      expect(service.logedStatus()).toBe(true);
      expect(service.isLoading()).toBe(false);
    });

    it('should set isLoading false when no session', async () => {
      mockSupabase.getSession.mockResolvedValue(null);

      await service.checkSession();

      expect(service.isLoading()).toBe(false);
    });

    it('should set isLoading false on error', async () => {
      mockSupabase.getSession.mockRejectedValue(new Error('Network error'));

      await service.checkSession();

      expect(service.isLoading()).toBe(false);
    });
  });
});
