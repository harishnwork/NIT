// import test from 'node:test';
// import assert from 'node:assert/strict';
// import request from 'supertest';
// import { createApp } from '../src/app.js';
// import { db } from '../src/database/database.js';

// test('student credentials are validated against the users table', async () => {
//   const { app } = await createApp();

//   const userId = 'NIT2025001';
//   const password = 'master@2025';

//   const row = db
//     .prepare('SELECT id FROM users WHERE user_id = ? AND password = ?')
//     .get(userId, password);
//   assert.ok(row, 'expected seeded student record in users table');

//   const response = await request(app)
//     .post('/api/login')
//     .send({ role: 'Student', userId, password });

//   assert.equal(response.status, 200);
//   assert.equal(response.body.success, true);
//   assert.equal(response.body.user.role, 'Student');
//   assert.equal(response.body.redirect, '/portal');

//   const cookie = response.headers['set-cookie'][0].split(';', 1)[0];
//   const portalResponse = await request(app)
//     .get('/portal')
//     .set('Cookie', cookie);
//   assert.equal(portalResponse.status, 200);
// });

// test('admin can view and manage member lists from the database', async () => {
//   const { app } = await createApp();

//   const loginResponse = await request(app)
//     .post('/api/login')
//     .send({ role: 'Admin', userId: 'NITADMIN', password: 'admin@2025' });

//   assert.equal(loginResponse.status, 200);
//   assert.equal(loginResponse.body.success, true);
//   assert.equal(loginResponse.body.redirect, '/admin');

//   const cookie = loginResponse.headers['set-cookie'][0].split(';', 1)[0];
//   const listResponse = await request(app)
//     .get('/api/admin/members')
//     .set('Cookie', cookie);

//   assert.equal(listResponse.status, 200);
//   assert.ok(Array.isArray(listResponse.body.students));
//   assert.ok(Array.isArray(listResponse.body.staff));

//   const uniqueUserId = `NIT2025010-${Date.now()}`;

//   const createResponse = await request(app)
//     .post('/api/admin/members')
//     .set('Cookie', cookie)
//     .send({
//       role: 'Student',
//       user_id: uniqueUserId,
//       password: 'demo@123',
//       full_name: 'New Student Demo',
//       email: `demo-${Date.now()}@nit.edu`,
//       phone: '9999999999',
//       address: 'NIT Campus',
//     });

//   assert.equal(createResponse.status, 200);
//   assert.equal(createResponse.body.success, true);
// });
