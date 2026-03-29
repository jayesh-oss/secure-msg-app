import { arrayBufferToBase64 } from './utils';

export async function encryptMessage(
  key: CryptoKey,
  plaintext: string
): Promise<{ ciphertext: string; iv: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  
  const ciphertextBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    key,
    encoded
  );
  
  return { 
    ciphertext: arrayBufferToBase64(ciphertextBuffer), 
    iv: arrayBufferToBase64(iv.buffer) 
  };
}
