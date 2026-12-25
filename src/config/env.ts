import "dotenv/config";

function getNumber(name: string, fallback: number): number {
  const value = process.env[name];
  if (!value) return fallback;

  const parsed = Number(value);
  if (!Number.isNaN(parsed)) return parsed;

  throw new Error(`Environment variable ${name} must be a number`);
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  HOST: process.env.HOST ?? "0.0.0.0",
  PORT: getNumber("PORT", 4000),
  LOG_LEVEL: process.env.LOG_LEVEL ?? "info",
} as const;
