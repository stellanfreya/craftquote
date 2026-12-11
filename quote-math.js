(function (root) {
  "use strict";

  function toAmount(value) {
    var amount = Number(value);
    return Number.isFinite(amount) && amount > 0 ? amount : 0;
  }

  function clampPercentage(value) {
    return Math.min(100, toAmount(value));
  }

  function currencyDigits(currency) {
    try {
      return new Intl.NumberFormat("en", { style: "currency", currency: currency || "USD" })
        .resolvedOptions().maximumFractionDigits;
    } catch (error) {
      return 2;
    }
  }

  function roundAmount(value, digits) {
    var factor = Math.pow(10, digits);
    return Math.round((value + Number.EPSILON) * factor) / factor;
  }

  function calculateQuote(items, discountPercent, taxPercent, depositPercent, currency) {
    var digits = currencyDigits(currency);
    var lineItems = (Array.isArray(items) ? items : []).map(function (item) {
      return {
        amount: roundAmount(toAmount(item.quantity) * toAmount(item.rate), digits)
      };
    });
    var subtotal = roundAmount(lineItems.reduce(function (sum, item) {
      return sum + item.amount;
    }, 0), digits);
    var discountRate = clampPercentage(discountPercent) / 100;
    var taxRate = clampPercentage(taxPercent) / 100;
    var discount = roundAmount(subtotal * discountRate, digits);
    var taxableAmount = roundAmount(subtotal - discount, digits);
    var tax = roundAmount(taxableAmount * taxRate, digits);
    var total = roundAmount(taxableAmount + tax, digits);
    var depositRate = clampPercentage(depositPercent) / 100;
    var deposit = roundAmount(total * depositRate, digits);

    return {
      lineItems: lineItems,
      subtotal: subtotal,
      discount: discount,
      taxableAmount: taxableAmount,
      tax: tax,
      total: total,
      deposit: deposit,
      balance: roundAmount(total - deposit, digits)
    };
  }

  var api = { calculateQuote: calculateQuote };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CraftQuoteMath = api;
  }
}(typeof window !== "undefined" ? window : null));
