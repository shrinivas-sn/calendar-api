import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripTypeScriptTypes } from 'node:module';
import { CALENDAR_GUIDES } from '../src/content/guidesData.js';

// The guide samples are copied by readers, so run them against the API's real response shape.
const sample = (marker) => CALENDAR_GUIDES.flatMap((g) => g.sections)
  .find((s) => s.code?.includes(marker)).code
  .replace(/^import .*$/m, '').replace(/^export /gm, '');
const reply = (holidays) => async () => ({
  ok: true,
  json: async () => ({ success: true, data: [{ date: '2026-01-26', is_holiday: holidays.length > 0, holidays }] }),
});
const load = (code, name, fetch) => new Function('fetch', 'console', `${code}\nreturn ${name};`)(fetch, { log() {} });
const gazetted = { name: 'Republic Day', type: 'gazetted_holiday' };

async function workday(holidays) {
  const req = { body: { date: '2026-01-26', employeeState: 'KA' } };
  await load(sample('isWorkday'), 'isWorkday', reply(holidays))(req, {}, () => {});
  return req;
}

test('HRMS middleware closes on a gazetted holiday only', async () => {
  const closed = await workday([gazetted]);
  assert.equal(closed.isWorkingDay, false);
  assert.equal(closed.holidayDetails.name, 'Republic Day');
  assert.equal((await workday([{ name: 'Optional', type: 'restricted_holiday' }])).isWorkingDay, true);
  assert.equal((await workday([])).isWorkingDay, true);
});

test('Delhi check sample reads the holiday', async () => {
  const check = load(sample('checkDelhiHoliday'), 'checkDelhiHoliday', reply([gazetted]));
  assert.deepEqual(await check('2026-01-26'), { isHoliday: true, name: 'Republic Day', type: 'gazetted_holiday' });
});

test('bank day sample uses the RBI dates, not office holidays', async () => {
  const code = stripTypeScriptTypes(sample('checkBankingDay'));
  const check = load(code, 'checkBankingDay', reply([gazetted]));
  assert.equal((await check('2026-03-30', new Set(['2026-03-30']))).isWorkingBankingDay, false);
  assert.equal((await check('2026-03-26', new Set())).isWorkingBankingDay, true);
  assert.equal((await check('2026-03-29', new Set())).reason, 'Sunday');
});
