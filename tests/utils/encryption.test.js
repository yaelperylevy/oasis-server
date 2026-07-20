// Tests for encryption utilities
const { encrypt, decrypt, hashValue, generateApiKey } = require('../../src/utils/encryption');

describe('Encryption Utils', () => {
  describe('encrypt/decrypt', () => {
    it('should encrypt and decrypt text correctly', () => {
      const originalText = 'my-secret-jira-token-12345';
      const encrypted = encrypt(originalText);
      const decrypted = decrypt(encrypted);

      expect(encrypted).toBeDefined();
      expect(encrypted).not.toEqual(originalText);
      expect(decrypted).toEqual(originalText);
    });

    it('should handle null values', () => {
      expect(encrypt(null)).toBeNull();
      expect(decrypt(null)).toBeNull();
    });

    it('should generate different encrypted values for same input', () => {
      const text = 'test-value';
      const encrypted1 = encrypt(text);
      const encrypted2 = encrypt(text);

      expect(encrypted1).not.toEqual(encrypted2);
      expect(decrypt(encrypted1)).toEqual(decrypt(encrypted2));
    });
  });

  describe('hashValue', () => {
    it('should hash value consistently', () => {
      const value = 'api-key-to-hash';
      const hash1 = hashValue(value);
      const hash2 = hashValue(value);

      expect(hash1).toEqual(hash2);
    });

    it('should generate different hashes for different values', () => {
      const hash1 = hashValue('value1');
      const hash2 = hashValue('value2');

      expect(hash1).not.toEqual(hash2);
    });
  });

  describe('generateApiKey', () => {
    it('should generate API key of default length', () => {
      const key = generateApiKey();
      expect(key).toHaveLength(64); // hex string is 2 chars per byte
    });

    it('should generate API key of custom length', () => {
      const key = generateApiKey(16);
      expect(key).toHaveLength(32); // hex string is 2 chars per byte
    });

    it('should generate unique keys', () => {
      const key1 = generateApiKey();
      const key2 = generateApiKey();

      expect(key1).not.toEqual(key2);
    });
  });
});
