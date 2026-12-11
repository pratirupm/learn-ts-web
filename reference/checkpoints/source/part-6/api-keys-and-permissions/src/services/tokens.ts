import type { AppDatabase } from '../db';
import {
  findApiToken,
  insertApiToken,
  listApiTokens,
  revokeApiToken,
  touchApiToken,
} from '../db/queries/tokens';
import type { ApiToken, User } from '../db/schema';
import { NotFound } from '../domain/errors';
import { hashToken, nowSeconds, randomToken } from '../security/tokens';

export type CreateTokenInput = {
  name: string;
  write: boolean;
};

export class TokenService {
  constructor(
    private readonly database: AppDatabase,
    private readonly now: () => number = () => Date.now(),
  ) {}

  create(userId: number, input: CreateTokenInput): { raw: string; token: ApiToken } {
    const scopes = input.write ? 'todos:read todos:write' : 'todos:read';
    const raw = randomToken('todo_');
    const token = insertApiToken(this.database.db, {
      userId,
      name: input.name,
      tokenHash: hashToken(raw),
      scopes,
      createdAt: nowSeconds(this.now()),
    });
    return { raw, token };
  }

  list(userId: number): ApiToken[] {
    return listApiTokens(this.database.db, userId);
  }

  verify(raw: string | undefined): { token: ApiToken; user: User } | null {
    if (!raw) return null;
    const found = findApiToken(this.database.db, hashToken(raw));
    if (!found) return null;
    touchApiToken(this.database.db, found.token.id, nowSeconds(this.now()));
    return found;
  }

  revoke(userId: number, tokenId: number): void {
    const token = revokeApiToken(this.database.db, userId, tokenId);
    if (!token) throw new NotFound('That API token does not exist.');
  }

  static scopes(token: ApiToken): string[] {
    return token.scopes.split(' ').filter(Boolean);
  }

  static hasScope(token: ApiToken, scope: string): boolean {
    return TokenService.scopes(token).includes(scope);
  }
}
