import type { PropertyDef } from "@repo/contract/workspace/properties";

const CURRENCIES = { dollar: "USD", euro: "EUR", pound: "GBP", yen: "JPY" } as const;

/** A number as its property's format writes it: 12.5 as "12.5%", or as "$12.50". */
export const numberText = (
  { format }: Pick<Extract<PropertyDef, { type: "number" }>, "format">,
  value: number,
) => {
  if (format === "number") {
    return new Intl.NumberFormat().format(value);
  }

  if (format === "percent") {
    // The style's own default rounds to a whole percent, unlike a plain number's.
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 3, style: "percent" }).format(
      value / 100,
    );
  }

  return new Intl.NumberFormat(undefined, {
    currency: CURRENCIES[format],
    style: "currency",
  }).format(value);
};
