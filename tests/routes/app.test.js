// Tests for app setup and general routes
const request = require('supertest');
const app = require('../../src/app');

describe('App Setup', () => {
  describe('Health Check', () => {
    it('GET /health should return 200', async () => {
      const response = await request(app).get('/health');
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('healthy');
    });
  });

  describe('External API Status', () => {
    it('GET /api/external/status should return 200 without authentication', async () => {
      const response = await request(app).get('/api/external/status');
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('operational');
    });
  });

  describe('404 Handler', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await request(app).get('/api/unknown/route');
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('CORS Configuration', () => {
    it('should include CORS headers in response', async () => {
      const response = await request(app)
        .get('/health')
        .set('Origin', process.env.CORS_ORIGIN || 'http://localhost:3000');
      
      expect(response.headers['access-control-allow-origin']).toBeDefined();
    });
  });

  describe('Security Headers', () => {
    it('should include security headers', async () => {
      const response = await request(app).get('/health');
      expect(response.headers['x-content-type-options']).toBeDefined();
      expect(response.headers['x-frame-options']).toBeDefined();
    });
  });

  describe('Body Parser Limits', () => {
    it('should reject body larger than limit', async () => {
      const largeBody = { data: 'x'.repeat(11 * 1024 * 1024) }; // 11MB
      const response = await request(app)
        .post('/api/auth/register')
        .send(largeBody);
      
      expect(response.status).toBe(413); // Payload Too Large
    });
  });
});
