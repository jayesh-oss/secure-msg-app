import { describe, it, expect } from 'vitest';
import { arrayBufferToBase64, base64ToArrayBuffer, generateRandomBytes } from '@/lib/crypto/utils';

describe('Crypto Utils', () => {
  it('U16: ArrayBuffer to Base64 roundtrip', () => {
    const bytes = generateRandomBytes(32);
    // Keep a copy of actual values since underlying array buffer can be tricky to compare directly
    const originalArray = Array.from(bytes);
    
    const base64 = arrayBufferToBase64(bytes.buffer as ArrayBuffer);
    const decodedBuffer = base64ToArrayBuffer(base64);
    const decodedArray = Array.from(new Uint8Array(decodedBuffer as any));
    
    expect(decodedArray).toEqual(originalArray);
  });
});
