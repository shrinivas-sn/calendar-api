'use strict';

// S12: one region list drives both data scripts and matches the data on disk.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const regions = require('../config/regions');

test('S12: 37 regions, unique codes, exactly one central entry', () => {
  assert.equal(regions.length, 37);
  assert.equal(new Set(regions.map((r) => r.code)).size, regions.length);
  assert.equal(regions.filter((r) => r.isCentral).length, 1);
  for (const r of regions) assert.ok(r.name && r.alias && r.code, JSON.stringify(r));
});

// Owner-approved 16/12/2026: a year may hold the central list alone (INDEX.json
// centralOnly) while the state lists are unavailable.
test('S12: region codes equal the region folders of the newest full data year', () => {
  const dataDir = path.join(__dirname, '..', 'data');
  const years = fs.readdirSync(dataDir).filter((n) => /^\d{4}$/.test(n)).map(Number).sort((a, b) => b - a);
  const foldersOf = (year) => fs.readdirSync(path.join(dataDir, String(year), 'IN'), { withFileTypes: true })
    .filter((d) => d.isDirectory()).map((d) => d.name);
  const centralOnly = (year) => JSON.parse(fs.readFileSync(path.join(dataDir, String(year), 'IN', 'INDEX.json'), 'utf8')).centralOnly === true;
  for (const year of years.filter(centralOnly)) assert.deepEqual(foldersOf(year), ['central']);
  const latestFull = years.find((year) => !centralOnly(year));
  assert.deepEqual(new Set(regions.map((r) => r.code)), new Set(foldersOf(latestFull)));
});
