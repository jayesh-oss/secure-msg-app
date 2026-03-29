export async function deriveEncryptionKey(
  privateKey: CryptoKey,
  publicKey: CryptoKey,
  salt: Uint8Array
): Promise<CryptoKey> {
  // Step 1: Derive raw shared secret via ECDH
  const sharedBits = await crypto.subtle.deriveBits(
    { name: "ECDH", public: publicKey },
    privateKey,
    256
  );
  
  // Step 2: Import as HKDF key material
  const hkdfKey = await crypto.subtle.importKey(
    "raw", 
    sharedBits, 
    "HKDF", 
    false, 
    ["deriveKey"]
  );
  
  // Step 3: Derive AES-GCM key via HKDF
  return crypto.subtle.deriveKey(
    { 
      name: "HKDF", 
      hash: "SHA-256", 
      salt: new Uint8Array(salt), 
      info: new TextEncoder().encode("e2ee-msg-key") 
    },
    hkdfKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}
