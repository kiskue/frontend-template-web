import { z } from 'zod';

/**
 * A moment in time from an API, such as "2026-03-01T09:00:00Z". Many servers write the time zone as
 * "+00:00", which Zod refuses without this option.
 */
export const dateTimeSchema = z.iso.datetime({ offset: true });
