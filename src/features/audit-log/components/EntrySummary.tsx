import type { AuditEntry } from '../types/audit-log.types';
import { describeAuditEntry, describeChange } from '../utils/describeAuditEntry';

import { EntryTime } from './EntryTime';

/** Who did what, as a sentence. On small screens, the time and the address are below it. */
export function EntrySummary({ entry }: { entry: AuditEntry }) {
  return (
    <div className="wrap-anywhere whitespace-normal">
      <p>
        <span className="font-medium">{entry.actor?.name ?? 'Somebody'}</span>{' '}
        {describeAuditEntry(entry)}
      </p>
      {entry.changes.map((change) => (
        <p key={change.field} className="text-caption text-muted-foreground">
          {describeChange(change)}
        </p>
      ))}
      <p className="text-caption text-muted-foreground lg:hidden">
        <EntryTime value={entry.occurredAt} /> from {entry.ipAddress}
      </p>
    </div>
  );
}
