import { and, eq, gt, lte } from 'drizzle-orm';
import type { AppDb } from '../index';
import { type Session, sessions, type User, users } from '../schema';

export function insertSession(
  db: AppDb,
  input: { userId: number; tokenHash: string; expiresAt: number; createdAt: number },
): Session {
  return db.insert(sessions).values(input).returning().get() as Session;
}

export function findSessionUser(
  db: AppDb,
  tokenHash: string,
  now: number,
): { session: Session; user: User } | null {
  const row = db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .get();
  return (row as { session: Session; user: User } | undefined) ?? null;
}

export function deleteSession(db: AppDb, tokenHash: string): void {
  db.delete(sessions).where(eq(sessions.tokenHash, tokenHash)).run();
}

export function deleteSessionsForUser(db: AppDb, userId: number): void {
  db.delete(sessions).where(eq(sessions.userId, userId)).run();
}

export function deleteExpiredSessions(db: AppDb, now: number): void {
  db.delete(sessions).where(lte(sessions.expiresAt, now)).run();
}
