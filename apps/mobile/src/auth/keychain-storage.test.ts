import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { keychainStorage } from "./keychain-storage.ts";
import type { Keychain } from "./keychain-storage.ts";

const WHEN_UNLOCKED = 5;
const WHEN_UNLOCKED_THIS_DEVICE_ONLY = 6;

interface Item {
  value: string;
  accessible: number;
}

const fakeKeychain = () => {
  const items = new Map<string, Item>();

  const keychain: Keychain = {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    getItem: (key) => items.get(key)?.value ?? null,
    getItemAsync: async (key) => await Promise.resolve(items.get(key)?.value ?? null),
    setItem: (key, value, options = {}) => {
      items.set(key, { accessible: options.keychainAccessible ?? WHEN_UNLOCKED, value });
    },
    setItemAsync: async (key, value, options = {}) => {
      items.set(key, { accessible: options.keychainAccessible ?? WHEN_UNLOCKED, value });
      await Promise.resolve();
    },
  };

  return { items, keychain };
};

describe("the Keychain the phone's session is kept in", () => {
  it("keeps every write for this phone alone, so no backup restores it onto another, and only while unlocked", async () => {
    const { items, keychain } = fakeKeychain();
    const storage = keychainStorage(keychain);

    storage.setItem("inteligir_cookie", "{}");
    await storage.setItemAsync("inteligir_cookie.0", "chunk");

    assert.deepStrictEqual(
      [...items.values()].map(({ accessible }) => accessible),
      [WHEN_UNLOCKED_THIS_DEVICE_ONLY, WHEN_UNLOCKED_THIS_DEVICE_ONLY],
    );
    assert.strictEqual(storage.getItem("inteligir_cookie"), "{}");
    assert.strictEqual(await storage.getItemAsync("inteligir_cookie.0"), "chunk");
  });
});
