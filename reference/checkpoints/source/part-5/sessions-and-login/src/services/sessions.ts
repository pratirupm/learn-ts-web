import type { Settings } from '../config';
import type { AppDatabase } from '../db';
import {
  deleteSession,
  deleteSessionsForUser,
  findSessionUser,
  insertSession,
} from '../db/queries/sessions';
import type { Session, User } from '../db/schema';
import { hashToken, nowSeconds, randomToken } from '../security/tokens';

export class SessionService {
  constructor(
    private readonly database: AppDatabase,
    private readonly settings: Settings,
    private readonly now: () => number = () => Date.now(),
  ) {}

  create(userId: number): string {
    const raw = randomToken('sess_');
    const createdAt = nowSeconds(this.now());
    insertSession(this.database.db, {
      userId,
      tokenHash: hashToken(raw),
      expiresAt: createdAt + this.settings.sessionTtl,
      createdAt,
    });
    return raw;
  }

  getUser(raw: string | undefined): { session: Session; user: User } | null {
    if (!raw) return null;
    return findSessionUser(this.database.db, hashToken(raw), nowSeconds(this.now()));
  }

  delete(raw: string | undefined): void {
    if (!raw) return;
    deleteSession(this.database.db, hashToken(raw));
  }

  deleteForUser(userId: number): void {
    deleteSessionsForUser(this.database.db, userId);
  }
}
