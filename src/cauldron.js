import { createClient } from "@helix/cauldron";

let client;

export function initCauldron() {
  client = createClient({
    key: process.env.CAULDRON_KEY,
    host: process.env.CAULDRON_HOST,
  });
  return client;
}

export function getCauldron() {
  if (!client) {
    throw new Error("Cauldron not initialized. Call initCauldron() at startup.");
  }
  return client;
}
