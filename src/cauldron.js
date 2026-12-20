import { createClient } from "helix-cauldron";
import path from "node:path";
import { fileURLToPath } from "node:url";

if (
  typeof process.loadEnvFile === "function" &&
  (!process.env.CAULDRON_KEY || !process.env.CAULDRON_HOST)
) {
  try {
    process.loadEnvFile(
      path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", ".env.local"),
    );
  } catch {
    // .env.local is optional when configuration is supplied by the environment.
  }
}

let client;
let initialized = false;

export function newActionId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `act_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

function getOrCreateClient() {
  if (!client) {
    client = createClient({
      key: process.env.CAULDRON_KEY,
      host: process.env.CAULDRON_HOST,
    });
  }
  return client;
}

export function initCauldron() {
  const actionId = newActionId();
  const startedAt = Date.now();
  const cauldron = getOrCreateClient();
  const base = {
    action_id: actionId,
    surface: "cauldron_init",
    step: "initialize",
  };
  cauldron.track("cauldron_init_attempted", base);
  initialized = true;
  cauldron.track("cauldron_initialized", {
    ...base,
    duration_ms: Date.now() - startedAt,
  });
  return cauldron;
}

export function getCauldron() {
  if (!initialized || !client) {
    const actionId = newActionId();
    const startedAt = Date.now();
    try {
      const cauldron = getOrCreateClient();
      cauldron.track("cauldron_client_unavailable_failed", {
        action_id: actionId,
        surface: "cauldron_client",
        step: "get_client",
        error_type: "Error",
        error_code: "cauldron_client_unavailable",
        duration_ms: Date.now() - startedAt,
      });
    } catch {
      // No client exists to report the unavailable failure through.
    }
    throw new Error("Cauldron not initialized. Call initCauldron() at startup.");
  }
  return client;
}
