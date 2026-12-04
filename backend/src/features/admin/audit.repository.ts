import { db } from '../../db/client.js';
import { auditLog } from '../../db/schema.js';

export async function recordAudit(action: string, target: string | null, details?: object) {
  await db.insert(auditLog).values({ actor: 'owner', action, target, details: details ?? null });
}
