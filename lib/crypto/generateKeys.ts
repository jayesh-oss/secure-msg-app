export async function generateKeyPair(): Promise<CryptoKeyPair> {
  return crypto.subtle.generateKey(
    {
      name: "ECDH",
      namedCurve: "P-256",
    },
    true, // Must be true so we can wrap and store it securely
    ["deriveKey", "deriveBits"]
  );
}
