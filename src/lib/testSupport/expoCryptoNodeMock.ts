// @ts-nocheck -- Jest runs this Node-only stand-in outside the Expo TS runtime.
/** Node AES-GCM stand-in for the installed expo-crypto API in Jest. */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const nodeCrypto = require('node:crypto');
let counter = 0;
class Key {
  constructor(readonly bytes: Buffer) {}
  static async generate() { return new Key(nodeCrypto.randomBytes(32)); }
  static async import(value: string) { return new Key(Buffer.from(value, 'hex')); }
  async encoded() { return this.bytes.toString('hex'); }
}
class Sealed {
  constructor(readonly bytes: Buffer) {}
  static fromCombined(value: Uint8Array) {
    // The Android bridge accepts UINT8_TYPED_ARRAY here, despite the public
    // BinaryInput type also allowing strings. Keep the stricter native contract.
    if (!(value instanceof Uint8Array)) throw new TypeError('fromCombined requires bytes on Android');
    return new Sealed(Buffer.from(value));
  }
  combined() { return this.bytes.toString('base64'); }
}
module.exports = {
  randomUUID: () => `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`,
  AESKeySize: { AES256: 256 },
  AESEncryptionKey: Key,
  AESSealedData: Sealed,
  aesEncryptAsync: async (plaintext: Uint8Array, key: Key, options: { additionalData: Uint8Array }) => {
    const iv = nodeCrypto.randomBytes(12);
    const cipher = nodeCrypto.createCipheriv('aes-256-gcm', key.bytes, iv);
    cipher.setAAD(Buffer.from(options.additionalData));
    const encrypted = Buffer.concat([cipher.update(Buffer.from(plaintext)), cipher.final()]);
    return new Sealed(Buffer.concat([iv, encrypted, cipher.getAuthTag()]));
  },
  aesDecryptAsync: async (sealed: Sealed, key: Key, options: { additionalData: Uint8Array }) => {
    const iv = sealed.bytes.subarray(0, 12);
    const tag = sealed.bytes.subarray(-16);
    const ciphertext = sealed.bytes.subarray(12, -16);
    const decipher = nodeCrypto.createDecipheriv('aes-256-gcm', key.bytes, iv);
    decipher.setAAD(Buffer.from(options.additionalData));
    decipher.setAuthTag(tag);
    return new Uint8Array(Buffer.concat([decipher.update(ciphertext), decipher.final()]));
  },
};
