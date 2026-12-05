// Laptop-only tooling for migrations. The app itself uses supabase-js.
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: { url: env('DATABASE_URL') },
  // auth.users belongs to Supabase: reference it, never migrate it.
  experimental: { externalTables: true },
  tables: { external: ['auth.users'] },
  migrations: {
    path: 'prisma/migrations',
    // The temporary shadow database has no auth schema, so stub what the SQL uses.
    initShadowDb: `
      create schema if not exists auth;
      create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql as 'select null::uuid';
    `,
  },
});
