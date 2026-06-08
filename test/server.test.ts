import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { diffLines, renderUnified } from '../src/server.js';

test('identical input yields all-eq entries', () => {
  const d = diffLines('a\nb\nc', 'a\nb\nc');
  assert.equal(d.length, 3);
  assert.ok(d.every((e) => e.op === 'eq'));
});

test('detects a single added line in the middle', () => {
  const d = diffLines('a\nb\nc', 'a\nx\nb\nc');
  const adds = d.filter((e) => e.op === 'add');
  const dels = d.filter((e) => e.op === 'del');
  assert.deepEqual(
    adds.map((e) => e.text),
    ['x'],
  );
  assert.equal(dels.length, 0);
});

test('detects a single removed line', () => {
  const d = diffLines('a\nb\nc', 'a\nc');
  const dels = d.filter((e) => e.op === 'del');
  assert.deepEqual(
    dels.map((e) => e.text),
    ['b'],
  );
});

test('replacement shows as del + add', () => {
  const d = diffLines('a\nb\nc', 'a\nB\nc');
  const dels = d.filter((e) => e.op === 'del');
  const adds = d.filter((e) => e.op === 'add');
  assert.deepEqual(
    dels.map((e) => e.text),
    ['b'],
  );
  assert.deepEqual(
    adds.map((e) => e.text),
    ['B'],
  );
});

test('renderUnified prefixes lines with +/-/space', () => {
  const d = diffLines('a\nb', 'a\nB');
  const u = renderUnified(d);
  assert.ok(u.includes(' a'));
  assert.ok(u.includes('-b'));
  assert.ok(u.includes('+B'));
});

test('empty inputs are handled', () => {
  assert.deepEqual(diffLines('', ''), [{ op: 'eq', text: '' }]);
  const d = diffLines('', 'x');
  assert.equal(d.filter((e) => e.op === 'add').length, 1);
});

test('replacement emits del before add', () => {
  const d = diffLines('a\nb\nc', 'a\nB\nc');
  const delIdx = d.findIndex((e) => e.op === 'del' && e.text === 'b');
  const addIdx = d.findIndex((e) => e.op === 'add' && e.text === 'B');
  assert.ok(delIdx >= 0 && addIdx >= 0);
  assert.ok(delIdx < addIdx, 'del should come before add');
});

test('renderUnified produces the full expected string', () => {
  const d = diffLines('a\nb\nc', 'a\nB\nc');
  assert.equal(renderUnified(d), ' a\n-b\n+B\n c');
});

test('handles multiple independent edits', () => {
  const d = diffLines('a\nb\nc\nd', 'a\nx\nc\ny');
  assert.deepEqual(
    d.filter((e) => e.op === 'del').map((e) => e.text),
    ['b', 'd'],
  );
  assert.deepEqual(
    d.filter((e) => e.op === 'add').map((e) => e.text),
    ['x', 'y'],
  );
  assert.deepEqual(
    d.filter((e) => e.op === 'eq').map((e) => e.text),
    ['a', 'c'],
  );
});

test('renderUnified of identical input has only space-prefixed lines', () => {
  const d = diffLines('a\nb', 'a\nb');
  assert.equal(renderUnified(d), ' a\n b');
});
