import { and, desc, eq, isNull } from 'drizzle-orm';
import type { AppDb } from '../index';
import { type ApiToken, apiTokens, type User, users } from '../schema';

export function insertApiToken(
  db: AppDb,
  input: {
    userId: number;
    name: string;
    tokenHash: string;
    scopes: string;
    createdAt: number;
  },
): ApiToken {
  return db.insert(apiTokens).values(input).returning().get() as ApiToken;
}

export function listApiTokens(db: AppDb, userId: number): ApiToken[] {
  return db
    .select()
    .from(apiTokens)
    .where(eq(apiTokens.userId, userId))
    .orderBy(desc(apiTokens.createdAt), desc(apiTokens.id))
    .all() as ApiToken[];
}

export function findApiToken(db: AppDb, tokenHash: string): { token: ApiToken; user: User } | null {
  const row = db
    .select({ token: apiTokens, user: users })
    .from(apiTokens)
    .innerJoin(users, eq(apiTokens.userId, users.id))
    .where(and(eq(apiTokens.tokenHash, tokenHash), isNull(apiTokens.revokedAt)))
    .get();
  return (row as { token: ApiToken; user: User } | undefined) ?? null;
}

export function revokeApiToken(db: AppDb, userId: number, tokenId: number): ApiToken | null {
  return (
    (db
      .update(apiTokens)
      .set({ revokedAt: Math.floor(Date.now() / 1000) })
      .where(and(eq(apiTokens.id, tokenId), eq(apiTokens.userId, userId)))
      .returning()
      .get() as ApiToken | undefined) ?? null
  );
}

export function touchApiToken(db: AppDb, tokenId: number, now: number): void {
  db.update(apiTokens).set({ lastUsedAt: now }).where(eq(apiTokens.id, tokenId)).run();
}
