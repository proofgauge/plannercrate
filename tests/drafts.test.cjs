'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

// Run the embedded free app with real fonts, PDF generation and link audit.
// Only the browser controls, storage and clock are simulated.
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const source = html.slice(html.indexOf('var __defs = {}'), html.indexOf('__req("ui/app.js");'));
const script = new vm.Script(source + '\n__req("ui/app.js");');
const fontData = html.match(/id="pc-fonts">([^<]+)</)[1];
const key = 'plannercrate:v1:free';
const previous = JSON.stringify({
  settings: { title: 'First draft', palette: 'warm-sand', daily: false, notesPages: 3 },
  preset: null, mode: 'pro'
});

function storage(value = previous) {
  return {
    value, writes: 0,
    getItem(k) {
      if (this.blocked) throw new Error('Storage unavailable');
      assert.equal(k, key);
      return this.value;
    },
    setItem(k, data) {
      if (this.full) throw new Error('Storage full');
      assert.equal(k, key);
      this.value = data;
      this.writes++;
    }
  };
}

async function open(localStorage) {
  const nodes = new Map(), timers = new Map();
  function node(id) {
    if (!nodes.has(id)) {
      const attrs = new Map(), events = new Map();
      nodes.set(id, {
        value: '', textContent: '', checked: false, dataset: {}, validity: { valid: true },
        classList: { add() {}, remove() {}, toggle() {} },
        querySelector: () => ({}),
        setAttribute: (k, v) => attrs.set(k, v), hasAttribute: k => attrs.has(k),
        removeAttribute: k => attrs.delete(k),
        addEventListener: (name, fn) => events.set(name, fn),
        fire(type, value) {
          if (value !== undefined) this.value = value;
          events.get(type)({ type, target: this });
        },
        focus() { document.activeElement = this; }
      });
    }
    return nodes.get(id);
  }
  node('pc-fonts').textContent = fontData;
  const document = {
    documentElement: { dataset: { edition: 'free' } }, fonts: { add() {} },
    getElementById: node, querySelectorAll: () => [], addEventListener() {}
  };
  script.runInNewContext({
    document, localStorage, TextEncoder, TextDecoder, atob,
    FontFace: class { async load() {} },
    setTimeout(fn, ms) { timers.set(fn, ms); return fn; },
    clearTimeout(fn) { timers.delete(fn); }
  });
  await new Promise(setImmediate); // finish registering fonts
  assert.equal(document.documentElement.dataset.ready, '1', node('auditBadge').textContent);
  async function tick(ms) {
    const calls = Array.from(timers.keys()).filter(fn => timers.get(fn) === ms);
    assert.equal(calls.length, 1, 'one pending timer at ' + ms + ' ms');
    timers.delete(calls[0]);
    await calls[0]();
  }
  return { node, tick, timers, document };
}

test('text is durable before the preview timer and restores only the original draft fields', async () => {
  const old = JSON.parse(previous);
  old.settings.unrelated = 'ignore';
  old.page = 20;
  const store = storage(JSON.stringify(old));
  const tab = await open(store);
  assert.equal(store.writes, 0);
  tab.node('fTitle').fire('input', 'Early edit');
  tab.node('fTitle').fire('input', 'New  draft');
  assert.deepEqual([...tab.timers.values()], [350]);
  assert.equal(tab.node('downloadBtn').disabled, true);
  const saved = JSON.parse(store.value);
  assert.equal(saved.settings.title, 'New  draft');
  assert.deepEqual(Object.keys(saved).sort(), ['mode', 'preset', 'settings']);
  assert.equal('unrelated' in saved.settings, false);
  const reload = await open(store); // close before the 350 ms callback
  assert.equal(reload.node('fTitle').value, 'New  draft');
  assert.ok(reload.node('preview').innerHTML.includes('New draft'));
  assert.equal(store.writes, 2);
});

test('an unprintable title and subsequent palette edit survive together, then recover', async () => {
  const store = storage();
  const first = await open(store);
  first.node('fTitle').fire('input', 'Study 日本');
  await first.tick(350);
  assert.equal(first.node('fTitle').hasAttribute('aria-invalid'), true);
  first.node('fPalette').fire('change', 'sage-linen');
  first.node('modeBeginner').fire('click');
  const { node, tick, document } = await open(store);
  assert.equal(node('fPalette').value, 'sage-linen');
  assert.equal(node('fTitle').value, 'Study 日本');
  assert.equal(node('downloadBtn').disabled, true);
  assert.equal(node('editTitle').hidden, false);
  node('editTitle').fire('click');
  assert.equal(document.activeElement, node('fTitle'));
  node('fTitle').fire('input', 'Café Planner');
  await tick(350);
  assert.equal(node('fTitle').hasAttribute('aria-invalid'), false);
  assert.equal(node('downloadBtn').disabled, true); // still awaiting the PDF audit
  await tick(60);
  assert.equal(node('auditBadge').dataset.state, 'ok', node('auditBadge').textContent);
  assert.equal(node('downloadBtn').disabled, false);
  assert.equal(JSON.parse(store.value).settings.title, 'Café Planner');
});

test('storage failures keep the previous draft, support retry and do not block an audited PDF', async () => {
  const store = storage();
  const { node, tick } = await open(store);
  store.full = true;
  node('fTitle').fire('input', 'Retry this');
  assert.equal(store.value, previous);
  assert.equal(node('retrySave').hidden, false);
  assert.match(node('draftStatus').textContent, /Could not save/);
  await tick(350);
  await tick(60);
  assert.equal(node('downloadBtn').disabled, false);
  assert.match(node('draftStatus').textContent, /Could not save/);
  store.full = false;
  store.blocked = true;
  node('retrySave').fire('click');
  assert.equal(store.writes, 0);
  store.blocked = false;
  node('retrySave').fire('click');
  assert.equal(JSON.parse(store.value).settings.title, 'Retry this');
  assert.equal(node('retrySave').hidden, true);
  assert.match(node('draftStatus').textContent, /saved in this browser/);
});

test('a broken draft and a newer save from another tab cannot be overwritten by accident', async () => {
  const store = storage('{broken');
  const { node } = await open(store);
  assert.equal(store.writes, 0);
  assert.match(node('draftStatus').textContent, /Could not read/);
  node('modePro').fire('click');
  node('fTitle').fire('input', 'Here');
  assert.equal(store.value, '{broken');
  assert.match(node('retrySave').textContent, /Replace/);
  store.value = previous; // changed again after the warning appeared
  node('retrySave').fire('click');
  assert.equal(store.value, previous);
  node('retrySave').fire('click');
  assert.equal(JSON.parse(store.value).settings.title, 'Here');
  assert.equal(store.writes, 1);
});
