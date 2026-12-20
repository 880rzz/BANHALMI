import test from 'node:test';
import assert from 'node:assert/strict';
import {referenceDate} from '../tools/reference-date.mjs';

test('reference dates remain dated after the archive year rolls over', () => {
  for (const date of ['2026-12-31','2027','2027-01-01','2027-02','2028-02-29']) {
    assert.equal(referenceDate(date),date);
  }
  for (const date of [null,'1899','2026-02-29','2027-02-29','2027-13','2027-04-31','2027-01-01T04:30:00Z']) {
    assert.equal(referenceDate(date),null);
  }
});
