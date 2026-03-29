import { describe, it, expect } from 'vitest';
import { generateKeyPair, exportPublicKeyAsJwk, importPublicKeyFromJwk } from '@/lib/crypto';

describe('Crypto Keys Generation', () => {
  it('U1: Key pair generation', async () => {
    const keyPair = await generateKeyPair();
    expect(keyPair).toHaveProperty('publicKey');
    expect(keyPair).toHaveProperty('privateKey');
    expect(keyPair.publicKey.extractable).toBe(true);
    expect(keyPair.privateKey.extractable).toBe(true);
  });

  it('U2: Key pair uniqueness', async () => {
    const k1 = await generateKeyPair();
    const k2 = await generateKeyPair();
    const e1 = await exportPublicKeyAsJwk(k1.publicKey);
    const e2 = await exportPublicKeyAsJwk(k2.publicKey);
    expect(e1.x).not.toBe(e2.x);
    expect(e1.y).not.toBe(e2.y);
  });

  it('U3: Public key export/import', async () => {
    const keyPair = await generateKeyPair();
    const exported = await exportPublicKeyAsJwk(keyPair.publicKey);
    const imported = await importPublicKeyFromJwk(exported);
    const reExported = await exportPublicKeyAsJwk(imported);
    expect(reExported).toEqual(exported);
  });
});
