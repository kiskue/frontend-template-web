import type { AuditEntry } from '../types/audit-log.types';

/** How a sentence goes on when it worked, and after "tried to" when it did not. */
const PHRASES = {
  signed_in: ['signed in', 'sign in as {name}'],
  signed_out: ['signed out', 'sign out'],
  account_created: ['created an account', 'create an account'],
  password_changed: ['chose a new password', 'choose a new password'],
  user_added: ['added {name}', 'add {name}'],
  user_updated: ['updated the details of {name}', 'update the details of {name}'],
  user_suspended: ['suspended {name}', 'suspend {name}'],
  user_deleted: ['deleted {name}', 'delete {name}'],
  role_changed: ['changed the role of {name}', 'change the role of {name}'],
  forbidden_request: ['used something off limits', 'use something that is off limits'],
} as const;

/** The actions of this version of the app. The server can send others, and they stay readable. */
export type AuditAction = keyof typeof PHRASES;

function isKnownAction(action: string): action is AuditAction {
  return Object.hasOwn(PHRASES, action);
}

/** Makes a technical name readable: "accessExpiresOn" becomes "access expires on". */
function toWords(name: string): string {
  return name
    .replaceAll('_', ' ')
    .replaceAll(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase();
}

/** Completes a sentence that starts with the name of the person who did it. */
export function describeAuditEntry({ action, outcome, target }: AuditEntry): string {
  if (!isKnownAction(action)) {
    return target ? `${toWords(action)}: ${target.name}` : toWords(action);
  }

  const [done, tried] = PHRASES[action];
  const phrase = outcome === 'success' ? done : `tried to ${tried}`;

  return phrase.replace('{name}', () => target?.name ?? 'someone unknown');
}

/** The values stay as the server wrote them. Nobody should have to guess what a log means. */
export function describeChange({ field, from, to }: AuditEntry['changes'][number]): string {
  return `${toWords(field)}: ${from ?? 'none'} to ${to ?? 'none'}`;
}
