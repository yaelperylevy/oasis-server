// Encryption utilities for sensitive data
const crypto = require('crypto');
require('dotenv').config();

const ENCRYPTION_KEY = (process.env.ENCRYPTION_KEY || 'default-key-change-in-production').padEnd(32, '0').slice(0, 32);

/**
 * Encrypt sensitive data (e.g., Jira API tokens)
 * @param {string} text - Text to encrypt
 * @returns {string} - Encrypted text in format: iv:encrypted
 */
function encrypt(text) {
  if (!text) return null;
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `${iv.toString('hex')}:${encrypted}`;
}

/**
 * Decrypt sensitive data
 * @param {string} encryptedText - Encrypted text in format: iv:encrypted
 * @returns {string} - Decrypted text
 */
function decrypt(encryptedText) {
  if (!encryptedText) return null;
  const parts = encryptedText.split(':');
  if (parts.length !== 2) {
    throw new Error('Invalid encrypted format');
  }
  const iv = Buffer.from(parts[0], 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
  let decrypted = decipher.update(parts[1], 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

/**
 * Hash a value (for API keys)
 * @param {string} value - Value to hash
 * @returns {string} - SHA256 hash
 */
function hashValue(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/**
 * Generate a random API key
 * @param {number} length - Length of the key (default: 32)
 * @returns {string} - Random API key
 */
function generateApiKey(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

module.exports = {
  encrypt,
  decrypt,
  hashValue,
  generateApiKey,
};
