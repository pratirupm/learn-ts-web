import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import { loadSettings } from '../config';
import { AppDatabase } from './index';

const settings = loadSettings();
const database = new AppDatabase(settings.databasePath);
try {
  migrate(database.db, { migrationsFolder: './drizzle' });
  console.log(`Migrations applied to ${settings.databasePath}`);
} finally {
  database.close();
}
