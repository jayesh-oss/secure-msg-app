import { openDB, DBSchema } from 'idb';

interface SecureMsgDB extends DBSchema {
  keys: {
    key: string;
    value: {
      userId: string;
      wrappedPrivateKey: ArrayBuffer;
      wrapIv: Uint8Array;
      publicKeyJwk: JsonWebKey;
      salt: Uint8Array;
    };
  };
}

const DB_NAME = 'secure-msg-store';
const STORE_NAME = 'keys';

async function getDB() {
  return openDB<SecureMsgDB>(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'userId' });
      }
    },
  });
}

// Derive a strong wrapping key from passphrase using PBKDF2
async function deriveWrappingKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  
  // Hash passphrase text
  const keyMaterial = await crypto.subtle.importKey(
    "raw", 
    enc.encode(passphrase), 
    { name: "PBKDF2" }, 
    false, 
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: new Uint8Array(salt),
      iterations: 600000,
      hash: "SHA-256"
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["wrapKey", "unwrapKey"]
  );
}

// Wrap and store keypair
export async function storeKeyPair(
  userId: string,
  passphrase: string, 
  keyPair: CryptoKeyPair
): Promise<void> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const wrappingKey = await deriveWrappingKey(passphrase, salt);

  const wrapIv = crypto.getRandomValues(new Uint8Array(12));

  const wrappedPrivateKey = await crypto.subtle.wrapKey(
    "pkcs8",
    keyPair.privateKey,
    wrappingKey,
    { name: "AES-GCM", iv: wrapIv }
  );
  
  const publicKeyJwk = await crypto.subtle.exportKey("jwk", keyPair.publicKey);

  const db = await getDB();
  await db.put(STORE_NAME, {
    userId,
    wrappedPrivateKey,
    wrapIv,
    publicKeyJwk,
    salt,
  });
}

// Load and unwrap private key
export async function loadPrivateKey(userId: string, passphrase: string): Promise<CryptoKey> {
  const db = await getDB();
  const data = await db.get(STORE_NAME, userId);
  
  if (!data) throw new Error("No keys found for user.");
  
  const wrappingKey = await deriveWrappingKey(passphrase, data.salt);
  
  try {
    return await crypto.subtle.unwrapKey(
      "pkcs8",
      data.wrappedPrivateKey,
      wrappingKey,
      { name: "AES-GCM", iv: new Uint8Array(data.wrapIv) },
      { name: "ECDH", namedCurve: "P-256" },
      false, // non-extractable again
      ["deriveKey", "deriveBits"]
    );
  } catch (error) {
    throw new Error("Invalid passphrase or corrupted key data.");
  }
}

// Get public key safely
export async function getStoredPublicKey(userId: string): Promise<JsonWebKey | null> {
  const db = await getDB();
  const data = await db.get(STORE_NAME, userId);
  return data ? data.publicKeyJwk : null;
}

export async function hasStoredKeys(userId: string): Promise<boolean> {
  const db = await getDB();
  const data = await db.get(STORE_NAME, userId);
  return !!data;
}

export async function clearKeys(userId: string): Promise<void> {
  const db = await getDB();
  await db.delete(STORE_NAME, userId);
}
