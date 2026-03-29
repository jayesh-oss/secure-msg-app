import { base64ToArrayBuffer } from './utils';

export async function decryptMessage(
  key: CryptoKey,
  ciphertextBase64: string,
  ivBase64: string
): Promise<string> {
  const ciphertextBuffer = base64ToArrayBuffer(ciphertextBase64);
  const ivBuffer = base64ToArrayBuffer(ivBase64);
  
  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: new Uint8Array(ivBuffer), tagLength: 128 },
    key,
    ciphertextBuffer
  );
  
  return new TextDecoder().decode(decryptedBuffer);
}
