import { configFromEnv, type KiddoConfig } from "@kiddo/sdk";

/** Returns the config, or the error message to show when .env is incomplete. */
export function loadConfig(): KiddoConfig | string {
  try {
    return configFromEnv(import.meta.env as Record<string, string | undefined>);
  } catch (err) {
    return (err as Error).message;
  }
}
