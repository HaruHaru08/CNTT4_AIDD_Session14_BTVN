import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

function startTestServer() {
  const dir = mkdtempSync(join(tmpdir(), 'laundry-test-'));
  const dbPath = join(dir, 'test.db');
  const port = 4399;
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
    proc.stderr.on('data', (chunk) => {
      const msg = chunk.toString();
      if (!msg.includes('ExperimentalWarning')) {
        // ignore experimental sqlite warning
      }
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      if (code !== null && code !== 0) reject(new Error(`Server exited with ${code}`));
    });
  });
}

test('Bug #7: 5 kg orders receive 10% discount on server', async () => {
  const srv = await startTestServer();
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
    }
  } finally {
    await srv.cleanup();
  }
});
