import { DEMO_ACCOUNTS } from '@/constants/demo-accounts';
import type { AuditEntry } from '@/features/audit-log';
import type { User, UserStatus } from '@/features/users';
import { isAdminRole, USER_ROLES, type UserRole } from '@/lib/permissions';
import { toCalendarDate } from '@/lib/utils/formatDate';

import { createAuditEntry } from './audit-log';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Newest first. The order decides when each person joined. */
const NAMES = [
  'Priya Nair',
  'Tomás Rivera',
  'Aiko Tanaka',
  'Lars Eriksen',
  'Chiamaka Obi',
  'Mateusz Nowak',
  'Leila Haddad',
  'Owen Gallagher',
  'Sofia Marchetti',
  'Kwame Mensah',
  'Ingrid Dahl',
  'Rafael Duarte',
  'Mei-Ling Chou',
  'Dmitri Volkov',
  'Hannah Goldberg',
  'Yusuf Demir',
  'Beatriz Santos',
  'Callum Fraser',
  'Noor Rahman',
  'Elena Petrova',
  'Jonas Weber',
  'Adaeze Nwosu',
  'Luca Romano',
  'Freya Lindqvist',
  'Hiro Watanabe',
  'Camille Laurent',
  'Samuel Okafor',
  'Marisol Vega',
  'Pieter de Vries',
  'Anjali Mehta',
  'Declan Murphy',
  'Zofia Kaminska',
  'Ahmed Farouk',
  'Grace Kim',
  'Viktor Horvat',
  'Nadia Benali',
  'Ethan Brooks',
  'Katarina Novak',
  'Joaquín Herrera',
  'Amara Diallo',
  'Stefan Ionescu',
  'Maya Cohen',
  'Finn Andersen',
  'Lucía Ortega',
  'Bao Nguyen',
  'Esther Adeyemi',
  'Oliver Hughes',
  'Parisa Karimi',
  'Marek Dvorak',
  'Chloe Martin',
  'Rohan Desai',
  'Agnes Virtanen',
  'Gabriel Costa',
  'Mina Park',
  'Henrik Olsen',
  'Tariq Mansour',
];

/** How many people joined in each of the past weeks, starting with the current one. */
const SIGNUPS_PER_WEEK = [3, 6, 4, 3, 5, 2, 3, 4, 2, 3, 1, 2];

const SECOND_ADMIN_NAME = 'Grace Kim';
const SUSPENSION_REASONS = [
  'Contract ended.',
  'Reported a lost laptop. Waiting for a new device.',
  'Several sign-in attempts from an unknown country.',
];

/** The role to try with this person, or undefined when they have no demo account. */
function getDemoRole(name: string): UserRole | undefined {
  return USER_ROLES.find((role) => DEMO_ACCOUNTS[role].name === name);
}

function getEmail(name: string): string {
  const demoRole = getDemoRole(name);
  if (demoRole) return DEMO_ACCOUNTS[demoRole].email;

  const asciiName = name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  return `${asciiName.replace(/[^a-z]+/g, '.')}@example.com`;
}

function getRole(name: string, index: number): UserRole {
  const demoRole = getDemoRole(name);
  if (demoRole) return demoRole;
  if (name === SECOND_ADMIN_NAME) return 'admin';

  return index % 3 === 0 ? 'editor' : 'viewer';
}

function getStatus(name: string, index: number): UserStatus {
  if (getDemoRole(name)) return 'active';
  if (index < 12 && index % 2 === 0) return 'invited';

  return index % 9 === 8 ? 'suspended' : 'active';
}

/** Spreads the people of one week over its days. Everyone else joined before the past weeks. */
function getAgeInMs(index: number): number {
  let firstIndexOfWeek = 0;

  for (const [week, signupCount] of SIGNUPS_PER_WEEK.entries()) {
    if (index < firstIndexOfWeek + signupCount) {
      const position = (index - firstIndexOfWeek + 1) / (signupCount + 1);

      return (week + position) * 7 * DAY_MS;
    }
    firstIndexOfWeek += signupCount;
  }

  return (SIGNUPS_PER_WEEK.length * 7 + (index - firstIndexOfWeek + 1) * 13) * DAY_MS;
}

function createUser(name: string, index: number, now: Date): User {
  const createdAt = new Date(now.getTime() - getAgeInMs(index));
  const status = getStatus(name, index);
  const hasEndDate = index % 5 === 1;

  return {
    id: `usr_${String(index + 1).padStart(4, '0')}`,
    name,
    email: getEmail(name),
    role: getRole(name, index),
    status,
    startDate: toCalendarDate(createdAt),
    accessExpiresOn: hasEndDate
      ? toCalendarDate(new Date(createdAt.getTime() + 240 * DAY_MS))
      : null,
    suspensionReason:
      status === 'suspended'
        ? (SUSPENSION_REASONS[index % SUSPENSION_REASONS.length] ?? null)
        : null,
    notes: index % 6 === 2 ? 'Prefers to be contacted by email.' : '',
    createdAt: createdAt.toISOString(),
    lastActiveAt:
      status === 'invited'
        ? null
        : new Date(now.getTime() - (index * index * 11 + 4) * MINUTE_MS).toISOString(),
  };
}

/** For demo accounts with a name that is not in the list, such as the super admin. */
function createDemoUser(role: UserRole, now: Date): User {
  const createdAt = new Date(now.getTime() - 420 * DAY_MS);

  return {
    ...DEMO_ACCOUNTS[role],
    id: `usr_${role}`,
    role,
    status: 'active',
    startDate: toCalendarDate(createdAt),
    accessExpiresOn: null,
    suspensionReason: null,
    notes: '',
    createdAt: createdAt.toISOString(),
    lastActiveAt: now.toISOString(),
  };
}

/** Creates the users the demo starts with: the same people every time, with dates around `now`. */
export function createSeedUsers(now: Date): User[] {
  const otherRoles = USER_ROLES.filter((role) => !NAMES.includes(DEMO_ACCOUNTS[role].name));

  return [
    ...otherRoles.map((role) => createDemoUser(role, now)),
    ...NAMES.map((name, index) => createUser(name, index, now)),
  ];
}

/** Derives a plausible history from the users, newest first. */
export function createSeedAuditLog(users: readonly User[], now: Date): AuditEntry[] {
  const admins = users.filter(({ role }) => isAdminRole(role));
  const [superAdmin, admin] = admins;
  const editor = users.find(({ name }) => name === DEMO_ACCOUNTS.editor.name);
  const hoursAgo = (hours: number) => new Date(now.getTime() - hours * HOUR_MS);

  const additions = users.slice(1, 22).map((target, index) =>
    createAuditEntry(
      {
        action: 'user_added',
        actor: admins[index % admins.length],
        target,
        changes: [{ field: 'role', from: null, to: target.role }],
      },
      new Date(target.createdAt),
    ),
  );
  const roleChanges = users.slice(24, 32).map((target, index) => {
    const from = target.role === 'viewer' ? 'editor' : 'viewer';

    return createAuditEntry(
      {
        action: 'role_changed',
        actor: superAdmin,
        target,
        changes: [{ field: 'role', from, to: target.role }],
      },
      hoursAgo(index * 41 + 2),
    );
  });
  const suspensions = users
    .filter(({ status }) => status === 'suspended')
    .map((target, index) =>
      createAuditEntry(
        {
          action: 'user_suspended',
          actor: superAdmin,
          target,
          changes: [{ field: 'status', from: 'active', to: 'suspended' }],
        },
        hoursAgo(index * 97 + 20),
      ),
    );
  const signIns = users
    .slice(0, 30)
    .flatMap((actor) =>
      actor.lastActiveAt === null
        ? []
        : createAuditEntry({ action: 'signed_in', actor }, new Date(actor.lastActiveAt)),
    );
  const failedSignIns = [admin, admin, undefined].map((target, index) =>
    createAuditEntry(
      { action: 'signed_in', target, outcome: 'failed', ipAddress: '203.0.113.7' },
      hoursAgo(index + 5),
    ),
  );
  const refusals = [
    createAuditEntry(
      {
        action: 'role_changed',
        actor: admin,
        target: superAdmin,
        outcome: 'denied',
        changes: [{ field: 'role', from: 'super_admin', to: 'viewer' }],
      },
      hoursAgo(31),
    ),
    createAuditEntry(
      {
        action: 'forbidden_request',
        actor: editor,
        outcome: 'denied',
      },
      hoursAgo(53),
    ),
  ];

  return [
    ...additions,
    ...roleChanges,
    ...suspensions,
    ...signIns,
    ...failedSignIns,
    ...refusals,
  ].sort((first, second) => second.occurredAt.localeCompare(first.occurredAt));
}
