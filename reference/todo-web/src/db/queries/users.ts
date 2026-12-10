import { eq } from 'drizzle-orm';
import type { AppDb } from '../index';
import { type User, users } from '../schema';

export function insertUser(
  db: AppDb,
  input: { email: string; passwordHash: string; createdAt: number },
): User {
  return db.insert(users).values(input).returning().get() as User;
}

export function findUserByEmail(db: AppDb, email: string): User | null {
  return (db.select().from(users).where(eq(users.email, email)).get() as User | undefined) ?? null;
}

export function findUserById(db: AppDb, id: number): User | null {
  return (db.select().from(users).where(eq(users.id, id)).get() as User | undefined) ?? null;
}

export function updateUserPassword(db: AppDb, userId: number, passwordHash: string): void {
  db.update(users).set({ passwordHash }).where(eq(users.id, userId)).run();
}
