import { describe, it, expect } from 'vitest';
import { generateKeyPair, deriveEncryptionKey, encryptMessage, decryptMessage } from '@/lib/crypto';
import { generateRandomBytes, base64ToArrayBuffer } from '@/lib/crypto/utils';

describe('Encryption and Decryption', () => {
  it('U6: Encrypt produces ciphertext', async () => {
    const pair = await generateKeyPair();
    const salt = generateRandomBytes(16);
    const key = await deriveEncryptionKey(pair.privateKey, pair.publicKey, salt);
    
    const { ciphertext, iv } = await encryptMessage(key, "Hello, World!");
    expect(ciphertext).toBeTruthy();
    expect(iv).toBeTruthy();
  });

  it('U7: Ciphertext is not plaintext', async () => {
    const pair = await generateKeyPair();
    const key = await deriveEncryptionKey(pair.privateKey, pair.publicKey, generateRandomBytes(16));
    const plaintext = "Hello, World!";
    
    const { ciphertext } = await encryptMessage(key, plaintext);
    const buffer = base64ToArrayBuffer(ciphertext);
    const decoded = new TextDecoder().decode(buffer);
    
    expect(decoded).not.toEqual(plaintext);
  });

  it('U8: Unique IV per encryption', async () => {
    const pair = await generateKeyPair();
    const key = await deriveEncryptionKey(pair.privateKey, pair.publicKey, generateRandomBytes(16));
    
    const enc1 = await encryptMessage(key, "Random text");
    const enc2 = await encryptMessage(key, "Random text");
    
    expect(enc1.iv).not.toEqual(enc2.iv);
  });

  it('U9: Decrypt produces plaintext', async () => {
    const pair = await generateKeyPair();
    const key = await deriveEncryptionKey(pair.privateKey, pair.publicKey, generateRandomBytes(16));
    const msg = "Secure message 🔐";
    
    const { ciphertext, iv } = await encryptMessage(key, msg);
    const decrypted = await decryptMessage(key, ciphertext, iv);
    
    expect(decrypted).toEqual(msg);
  });

  it('U10: Decrypt with wrong key fails', async () => {
    const pairA = await generateKeyPair();
    const pairB = await generateKeyPair();
    const salt = generateRandomBytes(16);
    
    const keyA = await deriveEncryptionKey(pairA.privateKey, pairA.publicKey, salt);
    const keyB = await deriveEncryptionKey(pairB.privateKey, pairB.publicKey, salt);
    
    const { ciphertext, iv } = await encryptMessage(keyA, "Secret");
    
    await expect(decryptMessage(keyB, ciphertext, iv)).rejects.toThrow();
  });

  it('U12: Decrypt with wrong IV fails', async () => {
    const pair = await generateKeyPair();
    const key = await deriveEncryptionKey(pair.privateKey, pair.publicKey, generateRandomBytes(16));
    
    const { ciphertext } = await encryptMessage(key, "Secret");
    
    // Create random fake IV (12 bytes base64)
    const fakeIv = btoa(String.fromCharCode(...generateRandomBytes(12)));
    
    await expect(decryptMessage(key, ciphertext, fakeIv)).rejects.toThrow();
  });

  it('U13: Empty string encryption', async () => {
    const pair = await generateKeyPair();
    const key = await deriveEncryptionKey(pair.privateKey, pair.publicKey, generateRandomBytes(16));
    
    const { ciphertext, iv } = await encryptMessage(key, "");
    const decrypted = await decryptMessage(key, ciphertext, iv);
    
    expect(decrypted).toEqual("");
  });

  it('U15: Unicode/emoji support', async () => {
    const pair = await generateKeyPair();
    const key = await deriveEncryptionKey(pair.privateKey, pair.publicKey, generateRandomBytes(16));
    const str = "日本語🎌 مرحبا 🔑";
    
    const { ciphertext, iv } = await encryptMessage(key, str);
    const decrypted = await decryptMessage(key, ciphertext, iv);
    
    expect(decrypted).toEqual(str);
  });
});
