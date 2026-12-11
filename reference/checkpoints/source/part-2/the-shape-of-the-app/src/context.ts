import type { Settings } from './config';
import type { AppDatabase } from './db';
import type { ApiToken, User } from './db/schema';
import type { RateLimiter } from './security/rate-limit';
import type { AuthService } from './services/auth';
import type { Mailer } from './services/mailer';
import type { SessionService } from './services/sessions';
import type { TaskService } from './services/tasks';
import type { TokenService } from './services/tokens';

export type AppServices = {
  tasks: TaskService;
  auth: AuthService;
  sessions: SessionService;
  tokens: TokenService;
  mailer: Mailer;
  rateLimiter: RateLimiter;
};

export type AppEnv = {
  Variables: {
    requestId: string;
    settings: Settings;
    db: AppDatabase;
    services: AppServices;
    user: User | null;
    csrfToken: string;
    apiUser: User;
    apiToken: ApiToken;
  };
};
