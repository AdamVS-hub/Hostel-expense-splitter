import test from 'node:test';
import assert from 'node:assert/strict';
import { rupeesToPaise, splitEqually } from '../utils/splitExpense.js';

test('converts rupees to integer paise without floating point rounding', () => {
  assert.equal(rupeesToPaise(' 100 '), 10000);
  assert.equal(rupeesToPaise('12.5'), 1250);
  assert.equal(rupeesToPaise(1.15), 115);
  assert.equal(rupeesToPaise('.01'), 1);
  assert.equal(rupeesToPaise('90071992547409.91'), Number.MAX_SAFE_INTEGER);
});

test('rejects invalid amounts instead of rounding or truncating them', () => {
  for (const value of [0, '0.00', -1, '1.001', 0.009, '90071992547409.92',
    '', ' ', '3e2', '10abc', NaN, Infinity, undefined, null, true, ['12']]) {
    assert.throws(() => rupeesToPaise(value), RangeError);
  }
});

test('splits ₹100 exactly and assigns the extra paisa in stable ID order', () => {
  const expected = {
    amountPaise: 10000,
    shares: [
      { memberId: 'a', amountPaise: 3334 },
      { memberId: 'b', amountPaise: 3333 },
      { memberId: 'c', amountPaise: 3333 },
    ],
  };
  assert.deepEqual(splitEqually('100', ['c', 'a', 'b']), expected);
  assert.deepEqual(splitEqually('100.00', ['b', 'c', 'a', 'b', ' A ']), expected);
});

test('requires a nonempty selection with valid member ID strings', () => {
  for (const ids of [[], undefined, 'a', [null], ['a', '  '], [123]]) {
    assert.throws(() => splitEqually('10', ids), /member/);
  }
});

test('every paisa is allocated and shares differ by at most one paisa', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  for (const amount of ['0.01', '0.03', '1.99', '900', '90071992547409.91']) {
    for (let count = 1; count <= ids.length; count++) {
      const { amountPaise, shares } = splitEqually(amount, ids.slice(0, count));
      const amounts = shares.map(share => share.amountPaise);
      assert.equal(shares.length, count);
      assert.ok(amounts.every(n => Number.isSafeInteger(n) && n >= 0));
      assert.equal(amounts.reduce((total, n) => total + n, 0), amountPaise);
      assert.ok(Math.max(...amounts) - Math.min(...amounts) <= 1);
    }
  }
});
