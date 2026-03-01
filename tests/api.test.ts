import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/index';
import { User } from '../src/models/User';

let mongod: MongoMemoryServer;
let app: any;
let server: any;
jest.setTimeout(20000);

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  // point application to in-memory Mongo
  await mongoose.connect(uri);
  const cfg = require('../src/config').default;
  cfg.mongoUri = uri;
  app = await createApp();
});

afterAll(async () => {
  if (server && server.close) await new Promise<void>((resolve) => server.close(() => resolve()));
  await mongoose.disconnect();
  await mongod.stop();
});

describe('authentication', () => {
  it('should register and login a user', async () => {
    const username = 'testuser';
    const password = 'pass';
    const res1 = await request(app).post('/auth/register').send({ username, password });
    expect(res1.status).toBe(200);

    const res2 = await request(app)
      .post('/auth/login')
      .send(`username=${username}&password=${password}`)
      .set('Content-Type', 'application/x-www-form-urlencoded');
    expect(res2.status).toBe(200);
  });
});

describe('fleet and device API', () => {
  let agent: any;
  beforeAll(async () => {
    // create admin and login
    await User.create({ username: 'admin', password: 'admin', role: 'admin' });
    server = app.listen();
    agent = request.agent(server);
    await agent
      .post('/auth/login')
      .send('username=admin&password=admin')
      .set('Content-Type', 'application/x-www-form-urlencoded');
  });

  it('should create and list fleets', async () => {
    const res = await agent.post('/api/fleets').send({ name: 'f1' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('f1');

    const list = await agent.get('/api/fleets');
    expect(list.body.length).toBe(1);
  });

  it('should upload an image and update properties', async () => {
    const buf = Buffer.from('abc');
    const res = await agent.post('/api/images').attach('file', buf, 'test.bin').field('version', '2.0');
    expect(res.status).toBe(200);
    const id = res.body.id;
    const props = await agent.put(`/api/images/${id}/properties`).send({ foo: 'bar' });
    expect(props.status).toBe(200);
    expect(props.body.properties.foo).toBe('bar');
  });

  it('admin can list users', async () => {
    const users = await agent.get('/api/admin/users');
    expect(users.status).toBe(200);
    expect(Array.isArray(users.body)).toBe(true);
  });

  it('rejects duplicate fleet names', async () => {
    const r1 = await agent.post('/api/fleets').send({ name: 'dupFleet' });
    expect(r1.status).toBe(200);
    const r2 = await agent.post('/api/fleets').send({ name: 'dupFleet' });
    expect(r2.status).toBe(400);
  });

  it('rejects duplicate deviceId across fleets', async () => {
    const fr = await agent.post('/api/fleets').send({ name: 'fleetForDeviceDup' });
    expect(fr.status).toBe(200);
    const fid = fr.body._id;
    const d1 = await agent.post(`/api/fleets/${fid}/devices`).send({ deviceId: 'uniqueDev' });
    expect(d1.status).toBe(200);
    const d2 = await agent.post(`/api/fleets/${fid}/devices`).send({ deviceId: 'uniqueDev' });
    expect(d2.status).toBe(400);
  });
});
