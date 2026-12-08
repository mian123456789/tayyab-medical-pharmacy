const { test } = require('node:test');
const assert = require('node:assert/strict');
const Medicine = require('../models/Medicine');
const fields = { name: 'Photo test', price: 10, quantity: 1, expiryDate: new Date('2099-01-01'), retailer: '507f1f77bcf86cd799439011' };

test('medicine photo is optional for existing records', () => {
  assert.equal(new Medicine(fields).validateSync(), undefined);
});

test('medicine accepts an uploaded PNG and allows removing it', () => {
  const medicine = new Medicine({ ...fields, image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9p0AAAAASUVORK5CYII=' });
  assert.equal(medicine.validateSync(), undefined);
  medicine.image = '';
  assert.equal(medicine.validateSync(), undefined);
});

test('medicine rejects unsupported and oversized photo values', () => {
  for (const image of ['javascript:alert(1)', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:image/png;base64,' + 'A'.repeat(850000)]) {
    assert.ok(new Medicine({ ...fields, image }).validateSync()?.errors.image);
  }
});
