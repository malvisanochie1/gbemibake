import { lt, sql } from 'drizzle-orm';

import { ORDER_LIMITS } from '../../config/business.js';
import { db } from '../../db/client.js';
import { auditLog, rateLimits } from '../../db/schema.js';
import { deleteExpiredVoiceNotes } from '../voice-notes/voice-notes.repository.js';

/** Daily housekeeping: expired voice notes, stale rate-limit windows, year-old audit entries. */
export async function runCleanup() {
  const voiceNotesDeleted = await deleteExpiredVoiceNotes(ORDER_LIMITS.voiceNoteRetentionDays);
  const rateLimitRows = await db
    .delete(rateLimits)
    .where(lt(rateLimits.windowStartedAt, sql`now() - interval '2 days'`))
    .returning({ key: rateLimits.key });
  const auditRows = await db
    .delete(auditLog)
    .where(lt(auditLog.createdAt, sql`now() - interval '365 days'`))
    .returning({ id: auditLog.id });

  return {
    voiceNotesDeleted,
    rateLimitsCleared: rateLimitRows.length,
    auditEntriesCleared: auditRows.length,
  };
}
