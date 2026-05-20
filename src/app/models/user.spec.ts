import { describe, it, expectTypeOf } from 'vitest';
import type { User, Profile } from './user';

describe('User Types', () => {
  it('Profile should have id, name, lastName, email, created_at', () => {
    const profile: Profile = {
      id: 'abc-123',
      name: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      created_at: '2024-01-01T00:00:00Z',
    };
    expectTypeOf(profile.id).toBeString();
    expectTypeOf(profile.name).toBeString();
    expectTypeOf(profile.lastName).toBeString();
    expectTypeOf(profile.email).toBeString();
    expectTypeOf(profile.created_at).toBeString();
  });

  it('User should have name, lastName?, email — NO password, NO terms', () => {
    const user: User = {
      name: 'Jane',
      email: 'jane@example.com',
    };
    expectTypeOf(user.name).toBeString();
    expectTypeOf(user.email).toBeString();
    expectTypeOf(user.lastName).toEqualTypeOf<string | undefined>();
    // Type-level: KeysOf should NOT include password or terms
    type UserKeys = keyof User;
    expectTypeOf<'password' extends UserKeys ? false : true>().toEqualTypeOf<true>();
    expectTypeOf<'terms' extends UserKeys ? false : true>().toEqualTypeOf<true>();
  });
});
