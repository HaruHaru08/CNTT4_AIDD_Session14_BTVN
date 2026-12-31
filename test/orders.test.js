import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';

function startTestServer(port = 4399, setupDb = null) {
  const dir = mkdtempSync(join(tmpdir(), 'laundry-test-'));
  const dbPath = join(dir, 'test.db');
  if (setupDb) setupDb(dbPath);

  const proc = spawn(process.execPath, ['server.js'], {
    env: {...process.env, PORT: String(port), DB_PATH: dbPath},
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Server start timeout')), 5000);
    proc.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('Dang chay o')) {
        clearTimeout(timer);
        resolve({
          baseUrl: `http://localhost:${port}`,
          cleanup: () =>
            new Promise((done) => {
              proc.once('exit', () => {
                rmSync(dir, {recursive: true, force: true, maxRetries: 5, retryDelay: 50});
                done();
              });
              proc.kill();
            }),
        });
      }
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      if (code !== null && code !== 0) reject(new Error(`Server exited with ${code}`));
    });
  });
}

test('Bug #7: 5 kg orders receive 10% discount on server', async () => {
  const srv = await startTestServer(4398);
  try {
    const cases = [
      {service: 'wash_dry', weight: 5, expectedTotal: 90000},
      {service: 'wash', weight: 5, expectedTotal: 67500},
      {service: 'wash_iron', weight: 5, expectedTotal: 135000},
    ];

    for (const c of cases) {
      const res = await fetch(`${srv.baseUrl}/api/orders`, {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({
          customer: 'Chị Hạnh Test',
          phone: '0901000999',
          service: c.service,
          weight: c.weight,
        }),
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(
        data.total,
        c.expectedTotal,
        `Expected ${c.service} ${c.weight}kg to cost ${c.expectedTotal}, got ${data.total}`,
      );
      assert.equal(data.express, false);
      assert.notEqual(data.pickupDate, data.receivedDate);
    }
  } finally {
    await srv.cleanup();
  }
});

test('Express laundry: +30% after discount and same-day pickup', async () => {
  const srv = await startTestServer(4399);
  try {
    const cases = [
      {service: 'wash_dry', weight: 3, expectedTotal: 78000},
      {service: 'wash_dry', weight: 5, expectedTotal: 117000},
    ];

    for (const c of cases) {
      const res = await fetch(`${srv.baseUrl}/api/orders`, {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({
          customer: 'Khách Gấp',
          phone: '0901000888',
          service: c.service,
          weight: c.weight,
          express: true,
        }),
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.total, c.expectedTotal);
      assert.equal(data.express, true);
      assert.equal(data.pickupDate, data.receivedDate);
    }
  } finally {
    await srv.cleanup();
  }
});

test('Express migration preserves legacy orders without express column', async () => {
  const srv = await startTestServer(4400, (dbPath) => {
    const db = new DatabaseSync(dbPath);
    db.exec(`CREATE TABLE orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer TEXT, phone TEXT, service TEXT, weight REAL, total INTEGER,
      status TEXT, received_date TEXT, pickup_date TEXT, delivered_date TEXT
    )`);
    db.prepare(
      'INSERT INTO orders (customer,phone,service,weight,total,status,received_date,pickup_date,delivered_date) VALUES (?,?,?,?,?,?,?,?,?)',
    ).run('Khách Cũ', '0901000777', 'wash_dry', 5, 100000, 'received', '2026-12-30', '2027-01-01', null);
    db.close();
  });

  try {
    const res = await fetch(`${srv.baseUrl}/api/orders`);
    assert.equal(res.status, 200);
    const orders = await res.json();
    assert.equal(orders.length, 1);
    assert.equal(orders[0].customer, 'Khách Cũ');
    assert.equal(orders[0].total, 100000);
    assert.equal(orders[0].pickupDate, '2027-01-01');
    assert.equal(orders[0].express, false);
  } finally {
    await srv.cleanup();
  }
});

test('Discount boundary: 4.9 kg no discount, 5 kg and 5.1 kg receive 10% discount', async () => {
  const srv = await startTestServer(4401);
  try {
    const cases = [
      {weight: 4.9, expectedTotal: 98000},
      {weight: 5, expectedTotal: 90000},
      {weight: 5.1, expectedTotal: 91800},
    ];

    for (const c of cases) {
      const res = await fetch(`${srv.baseUrl}/api/orders`, {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({
          customer: 'Khách Biên',
          phone: '0901000666',
          service: 'wash_dry',
          weight: c.weight,
        }),
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.total, c.expectedTotal);
    }
  } finally {
    await srv.cleanup();
  }
});

test('Express validation: accepts boolean or omitted, rejects non-boolean with HTTP 400', async () => {
  const srv = await startTestServer(4402);
  try {
    const validCases = [
      {payload: {express: true}, expectedExpress: true},
      {payload: {express: false}, expectedExpress: false},
      {payload: {}, expectedExpress: false},
    ];

    for (const c of validCases) {
      const res = await fetch(`${srv.baseUrl}/api/orders`, {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({
          customer: 'Khách Hợp Lệ',
          phone: '0901000555',
          service: 'wash',
          weight: 2,
          ...c.payload,
        }),
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.express, c.expectedExpress);
    }

    const invalidValues = ['true', 'false', 1, 0, null];
    for (const val of invalidValues) {
      const res = await fetch(`${srv.baseUrl}/api/orders`, {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({
          customer: 'Khách Sai Kiểu',
          phone: '0901000555',
          service: 'wash',
          weight: 2,
          express: val,
        }),
      });
      assert.equal(res.status, 400, `Expected HTTP 400 for express=${JSON.stringify(val)}`);
      const data = await res.json();
      assert.ok(data.error);
    }
  } finally {
    await srv.cleanup();
  }
});
