// A year published for the central government only (2027 until india.gov.in returns).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../src/index');
const { runYear } = require('../scripts/fetch-holidays');
const { verifyYear } = require('../scripts/verify-data');

const REAL = path.join(__dirname, '..', 'data');
let server;
let base;
before(async () => {
  server = createApp({ dataDir: REAL }).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/v1`;
});
after(() => server.close());
const get = async (url) => {
  const res = await fetch(base + url);
  return { status: res.status, body: await res.json() };
};

test('2027 central has the DoPT list and says it is central only', async () => {
  const { status, body } = await get('/holidays?country=IN&year=2027');
  assert.equal(status, 200);
  assert.equal(body.data.filter((h) => h.type === 'gazetted_holiday').length, 17);
  assert.equal(body.data.filter((h) => h.type === 'restricted_holiday').length, 32);
  assert.equal(body.meta.centralOnly, true);
  assert.ok(body.data.every((h) => h.source.startsWith('https://') && !h.source.includes('india.gov.in/calendar')));
});

test('a state has no 2027 list yet, and the answer says so', async () => {
  for (const url of [
    '/holidays?country=IN&year=2027&region=KA',
    '/calendar?country=IN&year=2027&region=KA',
    '/date/is-holiday?country=IN&date=2027-01-26&region=KA',
  ]) {
    const { status, body } = await get(url);
    assert.equal(status, 404, url);
    assert.match(body.message, /not published yet for 2027.*region=central/, url);
  }
  assert.equal((await get('/holidays?country=IN&year=2027&region=ZZ')).body.message, 'Region not found');
});

test('a state range or next holiday running into 2027 keeps working and names the missing year', async () => {
  const range = await get('/holidays/range?country=IN&start=2026-12-01&end=2027-02-01&region=KA');
  assert.equal(range.status, 200);
  assert.deepEqual(range.body.meta.yearsWithoutData, [2027]);
  assert.ok(range.body.data.every((h) => h.date.startsWith('2026-')));
  const next = await get('/date/next-holiday?country=IN&date=2026-12-31&region=KA');
  assert.equal(next.status, 200);
  assert.deepEqual(next.body.data, []);
  assert.deepEqual(next.body.meta.yearsWithoutData, [2027]);
});

test('the data check passes for the central-only year', () => {
  assert.deepEqual(verifyYear(REAL, 2027).errors, []);
});

test('when every region arrives, the whole year replaces the central-only one', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'central-only-'));
  fs.cpSync(path.join(REAL, '2027'), path.join(dir, '2027'), { recursive: true });
  const central = JSON.parse(fs.readFileSync(path.join(dir, '2027', 'IN', 'central', 'holidays.json'), 'utf8')).data;
  // Same dates, names and types as saved, so only the source differs.
  const items = central.map((h) => ({ attributes: { title: h.name, date: h.date, holiday_type: h.description.replace(' Holiday', '') } }));
  const res = await runYear({ year: 2027, dataDir: dir, fetchItems: async () => items, pause: async () => {}, finalPassDelay: async () => {}, log: () => {} });
  assert.equal(res.status, 'updated');
  assert.deepEqual(verifyYear(dir, 2027).errors, []);
  fs.rmSync(dir, { recursive: true, force: true });
});
