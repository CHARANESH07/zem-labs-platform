// Central typed access to environment configuration.
// Never import process.env directly elsewhere.

export type AuthProvider = "local" | "supabase";
export type StorageDriver = "local" | "s3";
export type QueueDriver = "local" | "redis";

function env(name: string, fallback = ""): string {
  const v = process.env[name];
  return v === undefined || v === "" ? fallback : v;
}

function bool(name: string, fallback = false): boolean {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  return v === "true" || v === "1";
}

function num(name: string, fallback: number): number {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export const config = {
  nodeEnv: env("NODE_ENV", "development"),
  isProd: env("NODE_ENV", "development") === "production",
  appUrl: env("NEXT_PUBLIC_APP_URL", "http://localhost:3000"),
  appName: env("APP_NAME", "ZEM Labs Internal Platform"),

  databaseUrl: env("DATABASE_URL", "file:./dev.db"),

  authProvider: env("AUTH_PROVIDER", "local") as AuthProvider,
  supabaseUrl: env("SUPABASE_URL", ""),
  supabaseAnonKey: env("SUPABASE_ANON_KEY", ""),
  supabaseServiceRoleKey: env("SUPABASE_SERVICE_ROLE_KEY", ""),
  jwtSecret: env("JWT_SECRET", "change-me-32-characters-minimum-for-local-dev"),
  jwtExpiresIn: env("JWT_EXPIRES_IN", "8h"),
  jwtRememberExpiresIn: env("JWT_REMEMBER_EXPIRES_IN", "720h"),
  seedEnabled: bool("SEED_ENABLED", false),

  storageDriver: env("STORAGE_DRIVER", "local") as StorageDriver,
  storageLocalPath: env("STORAGE_LOCAL_PATH", "./storage"),
  // S3-compatible storage: Cloudflare R2, or Neon Object Storage (AWS_* vars
  // pulled by `neon deploy`). R2_* overrides take precedence.
  r2Endpoint: env("R2_ENDPOINT", env("AWS_ENDPOINT_URL_S3", "")),
  r2AccessKeyId: env("R2_ACCESS_KEY_ID", env("AWS_ACCESS_KEY_ID", "")),
  r2SecretAccessKey: env("R2_SECRET_ACCESS_KEY", env("AWS_SECRET_ACCESS_KEY", "")),
  r2Bucket: env("R2_BUCKET", "zemlabs-documents"),
  r2PublicUrl: env("R2_PUBLIC_URL", ""),
  s3Region: env("R2_REGION", env("AWS_REGION", "auto")),

  queueDriver: env("QUEUE_DRIVER", "local") as QueueDriver,
  redisUrl: env("REDIS_URL", ""),

  rateLimitGlobal: num("RATE_LIMIT_GLOBAL", 120),
  rateLimitAuth: num("RATE_LIMIT_AUTH", 10),
  auditLogEnabled: bool("AUDIT_LOG_ENABLED", true),

  logLevel: env("LOG_LEVEL", "info"),
  pdfConcurrency: num("PDF_WORKER_CONCURRENCY", 2),
  playwrightChromiumPath: env("PLAYWRIGHT_CHROMIUM_PATH", ""),
};
