import { and, eq, isNotNull, isNull, lt, or, sql } from 'drizzle-orm';

import { db } from '../../db/client.js';
import { voiceNotes } from '../../db/schema.js';

export async function insertVoiceNote(values: typeof voiceNotes.$inferInsert) {
  const [note] = await db
    .insert(voiceNotes)
    .values(values)
    .returning({ id: voiceNotes.id, transcript: voiceNotes.transcript });
  return note;
}

export async function findVoiceNoteAudio(id: string) {
  const [note] = await db
    .select({
      audio: voiceNotes.audio,
      mimeType: voiceNotes.mimeType,
      sizeBytes: voiceNotes.sizeBytes,
    })
    .from(voiceNotes)
    .where(eq(voiceNotes.id, id));
  return note;
}

/** Unused uploads go after a day; notes attached to orders after the retention period. */
export async function deleteExpiredVoiceNotes(retentionDays: number): Promise<number> {
  const deleted = await db
    .delete(voiceNotes)
    .where(
      or(
        and(isNull(voiceNotes.attachedAt), lt(voiceNotes.createdAt, sql`now() - interval '1 day'`)),
        and(
          isNotNull(voiceNotes.attachedAt),
          lt(voiceNotes.createdAt, sql`now() - make_interval(days => ${retentionDays})`),
        ),
      ),
    )
    .returning({ id: voiceNotes.id });
  return deleted.length;
}

export async function totalStoredVoiceBytes(): Promise<number> {
  const [row] = await db
    .select({ total: sql<number>`coalesce(sum(${voiceNotes.sizeBytes}), 0)::bigint` })
    .from(voiceNotes);
  return Number(row?.total ?? 0);
}
