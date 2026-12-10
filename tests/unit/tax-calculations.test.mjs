import assert from "node:assert/strict";
import test from "node:test";
import {
  ColombiaVat19Strategy,
  TaxExemptStrategy
} from "../../lib/patterns/tax-strategy.ts";

test("U-01 calcula IVA del 19 % y descuenta del total", () => {
  const result = new ColombiaVat19Strategy().calculate(100, 10);

  assert.deepEqual(result, { tax: 19, total: 109 });
});

test("U-02 calcula factura exenta sin impuesto", () => {
  const result = new TaxExemptStrategy().calculate(100, 15);

  assert.deepEqual(result, { tax: 0, total: 85 });
});

test("redondea impuesto y total a dos decimales", () => {
  const result = new ColombiaVat19Strategy().calculate(12.34, 1.5);

  assert.deepEqual(result, { tax: 2.34, total: 13.18 });
});
