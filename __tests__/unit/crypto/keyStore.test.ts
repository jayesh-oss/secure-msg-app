import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { generateKeyPair, storeKeyPair, loadPrivateKey, hasStoredKeys, clearKeys, getStoredPublicKey } from '@/lib/crypto';
import "fake-indexeddb/auto"; // Needs missing package `fake-indexeddb` as a dev dependency later

describe('KeyStore via IndexedDB', () => {
  const userId = "test-user-id";
  const passphrase = "secure-passphrase-123";

  beforeEach(async () => {
    await clearKeys(userId);
  });

  // Skip this test in pure JSDOM if IDB isn't mocked properly, 
  // but fake-indexeddb provides a mock environment.
  it('U17: Key store: save and load', async () => {
    const pair = await generateKeyPair();
    await storeKeyPair(userId, passphrase, pair);
    
    const hasKeys = await hasStoredKeys(userId);
    expect(hasKeys).toBe(true);

    const loadedPrivateKey = await loadPrivateKey(userId, passphrase);
    expect(loadedPrivateKey.algorithm.name).toBe("ECDH");
    
    const loadedPublicKey = await getStoredPublicKey(userId);
    expect(loadedPublicKey).toBeTruthy();
  });

  it('U18: Key store: wrong passphrase throws', async () => {
    const pair = await generateKeyPair();
    await storeKeyPair(userId, passphrase, pair);
    
    await expect(loadPrivateKey(userId, "wrong-pass")).rejects.toThrow();
  });

  it('U20: Key store: clearKeys', async () => {
    const pair = await generateKeyPair();
    await storeKeyPair(userId, passphrase, pair);
    await clearKeys(userId);
    
    const hasKeys = await hasStoredKeys(userId);
    expect(hasKeys).toBe(false);
  });
});
