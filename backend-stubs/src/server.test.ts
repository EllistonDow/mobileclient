import request from 'supertest';
import app from './server';

jest.mock('node-fetch', () => ({
  __esModule: true,
  default: jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: async () => ({}),
    }),
  ),
}));

describe('demo orders API', () => {
  it('creates orders and persists them in memory', async () => {
    const initial = await request(app).get('/api/orders');
    const initialCount = Array.isArray(initial.body?.data) ? initial.body.data.length : 0;

    const createResponse = await request(app)
      .post('/api/orders')
      .send({
        customer: { email: 'demo@example.com', name: 'Demo Customer' },
        items: [
          { productId: 'sku-1', name: 'Sample', quantity: 2, price: 15, currency: 'CAD' },
        ],
      })
      .expect(201);

    expect(createResponse.body?.order?.id).toBeDefined();
    expect(createResponse.body?.order?.items).toHaveLength(1);

    const afterCreate = await request(app).get('/api/orders').expect(200);
    expect(afterCreate.body?.data?.length).toBe(initialCount + 1);
  });
});
