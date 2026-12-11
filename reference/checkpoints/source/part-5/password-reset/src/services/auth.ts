import type { Settings } from '../config';
import type { AppDatabase } from '../db';
import {
  deleteResetsForUser,
  findActiveReset,
  insertReset,
  markResetUsed,
} from '../db/queries/resets';
import { deleteSessionsForUser } from '../db/queries/sessions';
import { findUserByEmail, findUserById, insertUser, updateUserPassword } from '../db/queries/users';
import type { User } from '../db/schema';
import { Conflict, InvalidInput, Unauthorized } from '../domain/errors';
import {
  loginSchema,
  resetRequestSchema,
  resetSchema,
  signupSchema,
  validationErrors,
} from '../domain/models';
import { hashToken, nowSeconds, randomToken } from '../security/tokens';
import type { Mailer } from './mailer';

export class AuthService {
  constructor(
    private readonly database: AppDatabase,
    private readonly settings: Settings,
    private readonly mailer: Mailer,
    private readonly now: () => number = () => Date.now(),
  ) {}

  async signup(email: string, password: string): Promise<User> {
    const parsed = signupSchema.safeParse({ email, password });
    if (!parsed.success) {
      throw new InvalidInput('Check the account fields.', validationErrors(parsed.error));
    }
    const normalized = parsed.data.email;
    if (findUserByEmail(this.database.db, normalized)) {
      throw new Conflict('An account with that email already exists.');
    }
    const passwordHash = await Bun.password.hash(parsed.data.password, {
      algorithm: 'argon2id',
      memoryCost: this.settings.argon2MemoryCost,
      timeCost: this.settings.argon2TimeCost,
    });
    try {
      return insertUser(this.database.db, {
        email: normalized,
        passwordHash,
        createdAt: nowSeconds(this.now()),
      });
    } catch {
      throw new Conflict('An account with that email already exists.');
    }
  }

  async authenticate(email: string, password: string): Promise<User | null> {
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) return null;
    const user = findUserByEmail(this.database.db, parsed.data.email);
    if (!user) return null;
    const ok = await Bun.password.verify(parsed.data.password, user.passwordHash);
    return ok ? user : null;
  }

  async requestReset(email: string): Promise<string | null> {
    const parsed = resetRequestSchema.safeParse({ email });
    if (!parsed.success) {
      throw new InvalidInput('Enter a valid email address.', validationErrors(parsed.error));
    }
    const user = findUserByEmail(this.database.db, parsed.data.email);
    if (!user) return null;
    const raw = randomToken('reset_');
    const createdAt = nowSeconds(this.now());
    insertReset(this.database.db, {
      userId: user.id,
      tokenHash: hashToken(raw),
      expiresAt: createdAt + this.settings.resetTtl,
      createdAt,
    });
    await this.mailer.send({
      to: user.email,
      subject: 'Reset your password',
      text: `Open this link to reset your password: ${this.settings.baseUrl}/reset-password/${raw}`,
    });
    return raw;
  }

  validateReset(raw: string): boolean {
    return Boolean(findActiveReset(this.database.db, hashToken(raw), nowSeconds(this.now())));
  }

  async resetPassword(raw: string, password: string): Promise<User> {
    const parsed = resetSchema.safeParse({ password });
    if (!parsed.success) {
      throw new InvalidInput('Choose a new password.', validationErrors(parsed.error));
    }
    const reset = findActiveReset(this.database.db, hashToken(raw), nowSeconds(this.now()));
    if (!reset) throw new Unauthorized('That reset link is invalid or has expired.');
    const passwordHash = await Bun.password.hash(parsed.data.password, {
      algorithm: 'argon2id',
      memoryCost: this.settings.argon2MemoryCost,
      timeCost: this.settings.argon2TimeCost,
    });
    this.database.db.transaction(() => {
      updateUserPassword(this.database.db, reset.userId, passwordHash);
      markResetUsed(this.database.db, reset.id, nowSeconds(this.now()));
      deleteResetsForUser(this.database.db, reset.userId);
      deleteSessionsForUser(this.database.db, reset.userId);
    });
    const user = findUserById(this.database.db, reset.userId);
    if (!user) throw new Unauthorized('That reset link is invalid or has expired.');
    return user;
  }
}
