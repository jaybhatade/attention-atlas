const test = require('node:test');
const assert = require('node:assert/strict');
const {translate} = require('./lib/inference');

test('sample translation and attention dimensions', () => {
  const {source, target, attention} = translate('Move the red box to desk one.');
  assert.equal(target.join(' '), 'déplacez le boîtier rouge vers le bureau un');
  assert.equal(attention.length, target.length);
  for (const row of attention) {
    assert.equal(row.length, source.length);
    assert.ok(row.every(w => Number.isFinite(w) && w >= 0 && w <= 1));
    assert.ok(Math.abs(row.reduce((a, b) => a + b) - 1) < 1e-10);
  }
});
test('invalid input is rejected', () => {
  for (const value of [undefined, '', 'translate this', 'box '.repeat(33)])
    assert.throws(() => translate(value));
});
