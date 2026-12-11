#!/usr/bin/env node
// Compares two periods of exported search data and lists what moved.
//   node scripts/review-seo.mjs --current seo/data/google/2026-11-10 --previous seo/data/google/2026-10-13 [--top N] [--json]
// Each folder holds one period's page and query CSV files from one source (Search Console or
// Bing Webmaster Tools), and nothing else. Prints four lists; the seo skill's Review step
// (guides/review.md) turns them into proposed fixes. Exit 0 report made; 2 bad usage or input.
//
// Column names: UNVERIFIED. The help pages read on 11/11/2026 name the metrics (clicks,
// impressions, CTR, average position) and the dimensions (queries, pages) but not the export's
// header row: https://support.google.com/webmasters/answer/7576553,
// https://support.google.com/webmasters/answer/12919797,
// https://www.bing.com/webmasters/help/search-performance-c680da36. COLUMNS below is a guess
// to be confirmed against the owner's first real export. Columns are matched by name, never by
// position; any header not in COLUMNS stops the run (exit 2) and prints the names found, so the
// map can be corrected from the real file.
//
// The only band this script states is the one the review asks for: queries at an average
// position from 5 to 20. Every other list is sorted, never cut by a threshold; --top shortens.

import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const COLUMNS = {
  page: ['top pages', 'page', 'pages', 'url'],
  query: ['top queries', 'query', 'queries', 'keyword', 'keywords'],
  clicks: ['clicks'],
  impressions: ['impressions'],
  ctr: ['ctr'],
  position: ['position', 'average position', 'avg. position'],
};
const NEEDED = ['clicks', 'impressions', 'position'];
const BAND = { from: 5, to: 20 };

export class InputError extends Error {}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const source = text.replace(/^﻿/, '');
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') i += 1;
      row.push(field);
      if (row.some((value) => value.trim() !== '')) rows.push(row);
      row = [];
      field = '';
    } else field += char;
  }
  row.push(field);
  if (row.some((value) => value.trim() !== '')) rows.push(row);
  return rows;
}

function columnFor(header) {
  const name = header.trim().toLowerCase();
  return Object.keys(COLUMNS).find((column) => COLUMNS[column].includes(name));
}

const number = (value) => {
  const parsed = Number(String(value).replace(/[,%\s]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
};

// One folder -> { page: Map(key -> row), query: Map(key -> row) }.
export function readPeriod(dir) {
  const tables = { page: new Map(), query: new Map() };
  const files = readdirSync(dir).filter((name) => name.toLowerCase().endsWith('.csv')).sort();
  for (const file of files) {
    const [header = [], ...rows] = parseCsv(readFileSync(join(dir, file), 'utf8'));
    const columns = header.map(columnFor);
    const kind = columns.includes('page') ? 'page' : columns.includes('query') ? 'query' : null;
    const missing = NEEDED.filter((column) => !columns.includes(column));
    if (columns.includes(undefined) || !kind || missing.length) {
      throw new InputError(`${join(dir, file)}: unknown header row. Found: ${header.map((name) => name.trim()).join(', ')}. `
        + `Known names: ${Object.entries(COLUMNS).map(([column, names]) => `${column} = ${names.join(' | ')}`).join('; ')}. `
        + 'A page or query column and clicks, impressions and position are needed; edit COLUMNS from the real export.');
    }
    for (const values of rows) {
      const cell = (column) => values[columns.indexOf(column)] ?? '';
      const key = cell(kind).trim();
      if (!key) continue;
      if (tables[kind].has(key)) throw new InputError(`${key} appears twice in ${dir} (${tables[kind].get(key).file} and ${file}); keep one source per folder`);
      const clicks = number(cell('clicks'));
      const impressions = number(cell('impressions'));
      tables[kind].set(key, { clicks, impressions, ctr: impressions ? clicks / impressions : 0, position: number(cell('position')), file });
    }
  }
  if (!tables.page.size && !tables.query.size) throw new InputError(`no page or query rows in ${dir}`);
  return tables;
}

export function review({ current, previous, top }) {
  const now = readPeriod(current);
  const before = readPeriod(previous);
  const pair = (kind, key) => ({ key, previous: before[kind].get(key) ?? null, current: now[kind].get(key) ?? null });
  const cut = (rows) => (top ? rows.slice(0, top) : rows);
  const pages = (table) => [...table.keys()];

  const lostClicks = pages(now.page).map((key) => pair('page', key))
    .filter((row) => row.previous && row.previous.clicks > row.current.clicks)
    .sort((a, b) => (b.previous.clicks - b.current.clicks) - (a.previous.clicks - a.current.clicks));
  const positionBand = pages(now.query).map((key) => pair('query', key))
    .filter((row) => row.current.position >= BAND.from && row.current.position <= BAND.to)
    .sort((a, b) => b.current.impressions - a.current.impressions);
  const lowClickRate = pages(now.page).map((key) => pair('page', key))
    .filter((row) => row.current.impressions > 0)
    .sort((a, b) => a.current.ctr - b.current.ctr || b.current.impressions - a.current.impressions);
  const gone = pages(before.page).filter((key) => !now.page.has(key)).map((key) => pair('page', key))
    .sort((a, b) => b.previous.clicks - a.previous.clicks || b.previous.impressions - a.previous.impressions);

  return { lostClicks: cut(lostClicks), positionBand: cut(positionBand), lowClickRate: cut(lowClickRate), gone: cut(gone) };
}

const TITLES = {
  lostClicks: 'Pages that lost the most clicks',
  positionBand: `Queries at an average position from ${BAND.from} to ${BAND.to}, by impressions`,
  lowClickRate: 'Pages with impressions, lowest click rate first',
  gone: 'Pages in the previous export and not in the current one',
};

export function format(lists, { current, previous }) {
  const side = (row, field) => (row ? (field === 'file' ? row.file : String(Number(row[field].toFixed(2)))) : '-');
  const lines = [`review-seo: current ${current} vs previous ${previous}`];
  for (const [name, rows] of Object.entries(lists)) {
    lines.push('', `${TITLES[name]} (${rows.length})`);
    for (const row of rows) {
      const span = (field) => `${side(row.previous, field)} → ${side(row.current, field)}`;
      lines.push(`  ${row.key}  clicks ${span('clicks')} · impressions ${span('impressions')} · position ${span('position')} · ${span('file')}`);
    }
  }
  return lines.join('\n');
}

const USAGE = 'Usage: review-seo --current <dir> --previous <dir> [--top N] [--json]';

export function main(argv = process.argv.slice(2)) {
  let values;
  try {
    ({ values } = parseArgs({
      args: argv,
      options: { current: { type: 'string' }, previous: { type: 'string' }, top: { type: 'string' }, json: { type: 'boolean', default: false } },
    }));
  } catch (err) {
    console.error(`${err.message}\n${USAGE}`);
    return 2;
  }
  if (!values.current || !values.previous) {
    console.error(USAGE);
    return 2;
  }
  const top = values.top === undefined ? undefined : Number(values.top);
  if (top !== undefined && !(Number.isInteger(top) && top > 0)) {
    console.error(`--top takes a whole number above 0\n${USAGE}`);
    return 2;
  }
  let lists;
  try {
    lists = review({ current: values.current, previous: values.previous, top });
  } catch (err) {
    console.error(err instanceof InputError || err.code === 'ENOENT' || err.code === 'ENOTDIR' ? err.message : err.stack);
    return 2;
  }
  console.log(values.json ? JSON.stringify({ current: values.current, previous: values.previous, lists }, null, 2) : format(lists, values));
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = main();
}
