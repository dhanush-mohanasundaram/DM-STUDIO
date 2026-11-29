import { defineConfig } from 'drizzle-kit';

/**
 * Drizzle Kit is used for schema authoring and type generation only.
 *
 * Runtime migrations are owned by the Rust side (`src-tauri/migrations/*.sql`)
 * and are applied by the embedded migration runner on application start, so the
 * desktop binary is self-contained and migrations always ship with the build.
 */
export default defineConfig({
  schema: './src/lib/db/schema.ts',
  out: './drizzle',
  dialect: 'sqlite',
  strict: true,
  verbose: true,
});
