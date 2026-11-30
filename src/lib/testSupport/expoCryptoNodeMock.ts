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
  static fromCombined(value: string) { return new Sealed(Buffer.from(value, 'base64')); }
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
    return new Sealed(Buffer.concat([iv, cipher.getAuthTag(), encrypted]));
  },
  aesDecryptAsync: async (sealed: Sealed, key: Key, options: { additionalData: Uint8Array }) => {
    const iv = sealed.bytes.subarray(0, 12);
    const tag = sealed.bytes.subarray(12, 28);
    const ciphertext = sealed.bytes.subarray(28);
    const decipher = nodeCrypto.createDecipheriv('aes-256-gcm', key.bytes, iv);
    decipher.setAAD(Buffer.from(options.additionalData));
    decipher.setAuthTag(tag);
    return new Uint8Array(Buffer.concat([decipher.update(ciphertext), decipher.final()]));
  },
};
