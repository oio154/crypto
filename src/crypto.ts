const encoder = new TextEncoder();
const decoder = new TextDecoder();

const SALT_LEN = 16;
const IV_LEN = 12;
const PBKDF2_ITERATIONS = 310_000;

function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Web Crypto API wymaga HTTPS lub localhost.");
  }

  const baseKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  const saltBuffer = new Uint8Array(salt);
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptWithPassword(plaintext: string, password: string): Promise<string> {
  if (!password) throw new Error("Podaj hasło.");

  const salt = crypto.getRandomValues(new Uint8Array(SALT_LEN));
  const iv = crypto.getRandomValues(new Uint8Array(IV_LEN));
  const key = await deriveKey(password, salt);

  const cipherBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(plaintext)
  );

  const cipherBytes = new Uint8Array(cipherBuffer);
  const payload = new Uint8Array(SALT_LEN + IV_LEN + cipherBytes.length);
  payload.set(salt, 0);
  payload.set(iv, SALT_LEN);
  payload.set(cipherBytes, SALT_LEN + IV_LEN);

  return toBase64(payload);
}

export async function decryptWithPassword(payloadB64: string, password: string): Promise<string> {
  if (!password) throw new Error("Podaj hasło.");

  const payload = fromBase64(payloadB64.trim());
  if (payload.length <= SALT_LEN + IV_LEN) {
    throw new Error("Nieprawidłowy lub ucięty szyfrogram.");
  }

  const salt = payload.slice(0, SALT_LEN);
  const iv = payload.slice(SALT_LEN, SALT_LEN + IV_LEN);
  const cipherBytes = payload.slice(SALT_LEN + IV_LEN);

  const key = await deriveKey(password, salt);

  const plainBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    cipherBytes
  );

  return decoder.decode(plainBuffer);
}