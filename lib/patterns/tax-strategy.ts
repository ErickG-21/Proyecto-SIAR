export type InvoiceTax = { tax: number; total: number };

export interface TaxStrategy {
  calculate(subtotal: number, discount: number): InvoiceTax;
}

export class ColombiaVat19Strategy implements TaxStrategy {
  calculate(subtotal: number, discount: number): InvoiceTax {
    const tax = roundCurrency(subtotal * 0.19);
    return { tax, total: roundCurrency(subtotal + tax - discount) };
  }
}

export class TaxExemptStrategy implements TaxStrategy {
  calculate(subtotal: number, discount: number): InvoiceTax {
    return { tax: 0, total: roundCurrency(subtotal - discount) };
  }
}

export function getTaxStrategy(): TaxStrategy {
  switch (process.env.TAX_STRATEGY || "COLOMBIA_VAT_19") {
    case "COLOMBIA_VAT_19":
      return new ColombiaVat19Strategy();
    case "EXEMPT":
      return new TaxExemptStrategy();
    default:
      throw new Error("TAX_STRATEGY no está configurada con una estrategia reconocida.");
  }
}

function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}
