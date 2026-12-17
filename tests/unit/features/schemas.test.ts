import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import { registrationSchema } from '@/features/auth/schemas/registration.schema';
import { createUserSchema, updateUserSchema } from '@/features/users/schemas/user-form.schema';
import { userSearchSchema } from '@/features/users/schemas/user-search.schema';
import { userSchema } from '@/features/users/schemas/user.schema';

/** Returns the messages by field name, the way a form shows them. */
function getMessages(schema: z.ZodType, value: unknown): Record<string, string> {
  const result = schema.safeParse(value);
  const issues = result.success ? [] : result.error.issues;

  return Object.fromEntries(issues.map(({ path, message }) => [path.join('.'), message]));
}

const newUser = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  role: 'viewer',
  startDate: '2026-03-01',
  accessExpiresOn: '',
  notes: '',
  isInvitationSent: true,
};

describe('createUserSchema', () => {
  it('cleans up what people type', () => {
    const user = createUserSchema.parse({
      ...newUser,
      name: '  Ada Lovelace ',
      email: ' ada@example.com',
    });

    expect(user).toMatchObject({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      accessExpiresOn: null,
    });
  });

  it('tells a missing email address from a mistyped one', () => {
    expect(getMessages(createUserSchema, { ...newUser, email: '' }).email).toBe(
      'Enter an email address',
    );
    expect(getMessages(createUserSchema, { ...newUser, email: 'ada@' }).email).toBe(
      'Enter a valid email address, such as name@example.com',
    );
  });

  it('compares the two dates', () => {
    const messages = getMessages(createUserSchema, { ...newUser, accessExpiresOn: '2026-03-01' });

    expect(messages).toEqual({ accessExpiresOn: 'Choose a day after the start date' });
  });

  it('compares the dates even when another field is wrong, so that all problems show at once', () => {
    const messages = getMessages(createUserSchema, {
      ...newUser,
      name: '',
      accessExpiresOn: '2026-02-01',
    });

    expect(Object.keys(messages)).toEqual(['name', 'accessExpiresOn']);
  });
});

describe('an end date that makes no sense', () => {
  it.each(['incomplete', '12026-03-01', '2026-02-30'])('refuses %s', (accessExpiresOn) => {
    expect(getMessages(createUserSchema, { ...newUser, accessExpiresOn })).toEqual({
      accessExpiresOn: 'Choose a valid date',
    });
  });
});

describe('updateUserSchema', () => {
  const changes = { ...newUser, status: 'active', suspensionReason: '' };

  it('asks for a reason only when the user is suspended', () => {
    expect(getMessages(updateUserSchema, changes)).toEqual({});
    expect(getMessages(updateUserSchema, { ...changes, status: 'suspended' })).toEqual({
      suspensionReason: 'Say why this user is suspended',
    });
  });

  it('checks the length of the reason only while the field for it is on screen', () => {
    const suspensionReason = 'x'.repeat(201);

    expect(getMessages(updateUserSchema, { ...changes, suspensionReason })).toEqual({});
    expect(
      getMessages(updateUserSchema, { ...changes, status: 'suspended', suspensionReason }),
    ).toEqual({ suspensionReason: 'Use 200 characters or fewer' });
  });

  it('drops the reason when the user is active again', () => {
    const user = updateUserSchema.parse({ ...changes, suspensionReason: 'Lost laptop' });

    expect(user.suspensionReason).toBeNull();
  });
});

describe('registrationSchema', () => {
  const registration = {
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    password: 'correct horse battery',
    passwordConfirmation: 'correct horse battery',
  };

  it('accepts a complete registration', () => {
    expect(getMessages(registrationSchema, registration)).toEqual({});
  });

  it('compares the passwords', () => {
    expect(
      getMessages(registrationSchema, { ...registration, passwordConfirmation: 'correct horse' }),
    ).toEqual({ passwordConfirmation: 'The passwords do not match' });
  });

  it('does not complain about the repetition while the password itself is too short', () => {
    expect(
      getMessages(registrationSchema, {
        ...registration,
        password: 'short',
        passwordConfirmation: 'other',
      }),
    ).toEqual({ password: 'Use at least 15 characters' });
  });
});

describe('userSchema', () => {
  it.each(['2026-03-01T09:00:00Z', '2026-03-01T09:00:00.123+00:00', '2026-03-01T11:00:00+02:00'])(
    'accepts %s, because servers write the time zone in different ways',
    (createdAt) => {
      const user = {
        ...newUser,
        id: 'usr_1',
        status: 'active',
        accessExpiresOn: null,
        suspensionReason: null,
        createdAt,
        lastActiveAt: null,
      };

      expect(userSchema.parse(user).createdAt).toBe(createdAt);
    },
  );
});

describe('userSearchSchema', () => {
  it.each([
    ['sofia', 'sofia'],
    // The router reads these two as a number and as nothing, but both can be part of a name.
    [1234, '1234'],
    [null, 'null'],
    ['x'.repeat(500), 'x'.repeat(500)],
    [undefined, ''],
  ])('searches for the text in the address, whatever it looks like', (search, expected) => {
    expect(userSearchSchema.parse({ search }).search).toBe(expected);
  });

  it('replaces invalid values with their defaults', () => {
    expect(
      userSearchSchema.parse({ page: -3, role: 'king', sort: 'password', status: 'active' }),
    ).toEqual({
      search: '',
      role: undefined,
      status: 'active',
      sort: 'createdAt',
      order: 'desc',
      page: 1,
    });
  });
});
