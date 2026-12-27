'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

// Exercise the embedded writer and audit together using synthetic pages.
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const runtime = html.slice(html.indexOf('var __defs = {}'), html.indexOf('__defs["core/sha256.js"]'));
const modules = ['core/sha256.js', 'pdf-engine.js', 'planner/audit.js', 'planner/calendar.js'];
const source = modules.map(id => {
  const i = html.indexOf('__defs[' + JSON.stringify(id) + ']');
  const j = html.indexOf('\n__defs[', i);
  assert.ok(i >= 0 && j > i, id);
  return html.slice(i, j);
});
const load = vm.runInNewContext(runtime + source.join('\n') + '\n__req', { TextEncoder, TextDecoder });
const { PDFDocument } = load('pdf-engine.js');
const { auditPdf, badgeText } = load('planner/audit.js');
const { usHolidays, usWeek, isoWeek, key, buildCalendar } = load('planner/calendar.js');

function sample(targets) {
  const doc = new PDFDocument();
  for (const links of targets) {
    const page = doc.addPage(400, 600);
    links.forEach((target, i) => page.link(60 * i, 20, 50, 50, target));
  }
  return doc;
}

test('a planner with two isolated cycles cannot pass', () => {
  const report = auditPdf(sample([[1], [0], [3], [2]]).saveSync());
  assert.equal(report.passed, false);
  assert.deepEqual(Array.from(report.unreachable), [3, 4]);
  assert.match(badgeText(report), /2 unreachable pages/);
});

test('links resolve through several hops from the cover', () => {
  const targets = [[1], [2], [3], [0]];
  const doc = sample(targets);
  const first = doc.addOutline('Start', 0);
  doc.addOutline('Next', 1, { parent: first });
  const bytes = doc.saveSync();
  const text = Buffer.from(bytes).toString('latin1');
  assert.doesNotMatch(text, /\/A << \/S \/GoTo/);
  const report = auditPdf(bytes, { expectedTargets: targets, expectedOutlines: 2 });
  assert.equal(report.passed, true);
  assert.equal(report.minSide, 50);
  assert.equal(report.ok, 4);
  assert.equal(report.outlines, 2);
  assert.equal(auditPdf(bytes, { expectedOutlines: 3 }).passed, false);
});

test('the wrong destination fails even if the page exists and is reachable', () => {
  const doc = sample([[1, 2], [2], [0]]);
  const report = auditPdf(doc.saveSync(), { expectedTargets: [[2, 1], [2], [0]] });
  assert.equal(report.passed, false);
  assert.equal(report.mismatched, 2);
  assert.match(badgeText(report), /mismatch/);
});

test('a missing planned link fails even with all pages reachable', () => {
  const report = auditPdf(sample([[1], [0]]).saveSync(), { expectedTargets: [[1, 0], [0]] });
  assert.equal(report.passed, false);
  assert.ok(report.mismatched);
});

test('overlap disqualifies both tap targets', () => {
  const doc = sample([[1], [0]]);
  doc.pages[0].link(25, 20, 50, 50, 1);
  const report = auditPdf(doc.saveSync());
  assert.equal(report.passed, false);
  assert.equal(report.overlaps.length, 1);
  assert.equal(report.ok, 1);
});

test('adjacent tap targets may share an edge', () => {
  const doc = sample([[1], [0]]);
  doc.pages[0].link(50, 20, 40, 40, 1);
  assert.equal(auditPdf(doc.saveSync()).passed, true);
});

test('empty, small and off-page links fail', () => {
  assert.equal(auditPdf(sample([[]]).saveSync()).passed, false);
  for (const [x, width, field] of [[10, 39, 'tooSmall'], [-1, 42, 'outOfPage'], [10, 0, 'broken']]) {
    const doc = sample([[], [0]]);
    doc.pages[0].link(x, 20, width, 40, 1);
    const report = auditPdf(doc.saveSync());
    assert.equal(report.passed, false);
    assert.equal(report[field].length, 1);
  }
});

test('an unfinished PDF cannot produce a success badge', () => {
  const bytes = sample([[1], [0]]).saveSync();
  assert.throws(() => auditPdf(bytes.slice(0, -10)), /Incomplete/);
});

test('invalid page numbers cannot be serialized', () => {
  for (const target of [-1, 0.5, 8]) {
    assert.throws(() => sample([[target]]).saveSync(), /target page/);
  }
});

test('the Sunday row containing January 1 has one calendar week label', () => {
  assert.equal(usWeek({ y: 2026, m: 11, d: 27 }).year, 2027);
  assert.equal(usWeek({ y: 2026, m: 11, d: 31 }).week, 1);
  assert.equal(usWeek({ y: 2027, m: 0, d: 1 }).week, 1);
  assert.equal(usWeek({ y: 2027, m: 0, d: 3 }).week, 2);
  assert.equal(isoWeek({ y: 2027, m: 0, d: 1 }).week, 53);
});

test('Friday can observe the next New Year', () => {
  assert.equal(usHolidays(2027)['2027-12-31'], "New Year's Day (obs.)");
  assert.equal(usHolidays(2028)['2028-01-01'], "New Year's Day");
  assert.equal(usHolidays(2026)['2026-12-31'], undefined);
});

test('January 2027 maps all dates to the correct rows with either week start', () => {
  for (const [weekStart, count] of [['sun', 6], ['mon', 5]]) {
    const cal = buildCalendar({ startYear: 2027, months: 1, weekStart });
    assert.equal(cal.weeks.length, count);
    assert.equal(cal.days.length, 31);
    for (const day of cal.days) {
      const row = cal.months[0].rows.find(row => row.weekId === day.weekId);
      const cell = row.cells.find(cell => cell.dayId === day.id);
      assert.equal(key(cell.date), key(day.date));
    }
  }
});
