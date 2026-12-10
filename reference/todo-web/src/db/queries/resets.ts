import { and, eq, gt, isNull } from 'drizzle-orm';
import type { AppDb } from '../index';
import { type PasswordReset, passwordResets } from '../schema';

export function insertReset(
  db: AppDb,
  input: { userId: number; tokenHash: string; expiresAt: number; createdAt: number },
): PasswordReset {
  return db.insert(passwordResets).values(input).returning().get() as PasswordReset;
}

export function findActiveReset(db: AppDb, tokenHash: string, now: number): PasswordReset | null {
  return (
    (db
      .select()
      .from(passwordResets)
      .where(
        and(
          eq(passwordResets.tokenHash, tokenHash),
          isNull(passwordResets.usedAt),
          gt(passwordResets.expiresAt, now),
        ),
      )
      .get() as PasswordReset | undefined) ?? null
  );
}

export function markResetUsed(db: AppDb, id: number, usedAt: number): void {
  db.update(passwordResets).set({ usedAt }).where(eq(passwordResets.id, id)).run();
}

export function deleteResetsForUser(db: AppDb, userId: number): void {
  db.delete(passwordResets).where(eq(passwordResets.userId, userId)).run();
}
