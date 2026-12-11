"use strict";

var assert = require("node:assert/strict");
var test = require("node:test");
var calculateQuote = require("../quote-math").calculateQuote;

test("calculates discount before tax, then deposit and balance", function () {
  var result = calculateQuote([
    { quantity: 2, rate: 50 },
    { quantity: 1, rate: 100 }
  ], 10, 8, 25, "USD");

  assert.deepEqual(result, {
    lineItems: [{ amount: 100 }, { amount: 100 }],
    subtotal: 200,
    discount: 20,
    taxableAmount: 180,
    tax: 14.4,
    total: 194.4,
    deposit: 48.6,
    balance: 145.8
  });
});

test("ignores invalid and negative quantities or rates", function () {
  var result = calculateQuote([
    { quantity: -2, rate: 50 },
    { quantity: "not a number", rate: 100 },
    { quantity: 3, rate: 12.5 }
  ], 0, 0, 0, "USD");

  assert.deepEqual(result.lineItems, [{ amount: 0 }, { amount: 0 }, { amount: 37.5 }]);
  assert.equal(result.subtotal, 37.5);
  assert.equal(result.total, 37.5);
  assert.equal(result.deposit, 0);
  assert.equal(result.balance, 37.5);
});

test("caps percentage adjustments at one hundred percent", function () {
  var result = calculateQuote([{ quantity: 1, rate: 80 }], 150, 150, 150, "USD");

  assert.deepEqual(result.lineItems, [{ amount: 80 }]);
  assert.equal(result.discount, 80);
  assert.equal(result.tax, 0);
  assert.equal(result.total, 0);
  assert.equal(result.deposit, 0);
});

test("returns zero totals for an empty quote", function () {
  assert.deepEqual(calculateQuote([], 0, 0, 0, "USD"), {
    lineItems: [],
    subtotal: 0,
    discount: 0,
    taxableAmount: 0,
    tax: 0,
    total: 0,
    deposit: 0,
    balance: 0
  });
});

test("rounds deposits and balances to currency precision", function () {
  var result = calculateQuote([{ quantity: 1, rate: 10 }], 0, 0, 33.33, "USD");

  assert.equal(result.deposit + result.balance, result.total);
  assert.equal(result.deposit, 3.33);
  assert.equal(result.balance, 6.67);
});

test("uses zero fraction digits for currencies such as JPY", function () {
  var result = calculateQuote([{ quantity: 1, rate: 100.6 }], 0, 0, 50, "JPY");

  assert.equal(result.subtotal, 101);
  assert.equal(result.total, 101);
  assert.equal(result.deposit, 51);
  assert.equal(result.balance, 50);
});
