/**
 * Money helpers that are safe to import from client components.
 *
 * The chain works in `umbd` (six decimals); the shop shows MBD. The server
 * still validates every total with the same conversion, so a tampered cart
 * cannot change what is charged.
 */
export const MBD_DECIMALS = 6;

export function toBase(value: string | number): string {
  const text = typeof value === "number" ? value.toFixed(MBD_DECIMALS) : value.trim();
  const match = /^(-?)(\d+)(?:\.(\d*))?$/.exec(text);
  if (!match) throw new Error(`invalid amount: ${value}`);
  const [, sign, whole, fraction = ""] = match;
  if (fraction.length > MBD_DECIMALS) {
    throw new Error(`too many decimals: ${value}`);
  }
  const digits = `${whole}${fraction.padEnd(MBD_DECIMALS, "0")}`.replace(
    /^0+(?=\d)/,
    "",
  );
  const amount = BigInt(digits);
  return `${sign === "-" && amount !== 0n ? "-" : ""}${amount}`;
}

export function fromBase(value: string): string {
  const negative = value.startsWith("-");
  const digits = negative ? value.slice(1) : value;
  const padded = digits.padStart(MBD_DECIMALS + 1, "0");
  const whole = padded.slice(0, -MBD_DECIMALS);
  const fraction = padded.slice(-MBD_DECIMALS).replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole}${fraction ? `.${fraction}` : ""}`;
}

export function formatMoney(value: string, lang: "ru" | "en"): string {
  const amount = Number(fromBase(value));
  const formatted = new Intl.NumberFormat(lang === "ru" ? "ru-RU" : "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${formatted} MBD`;
}

export function sumBase(values: string[]): string {
  return values
    .reduce((total, value) => total + BigInt(value), 0n)
    .toString();
}

/** Base units for a display price like "10.90". */
export function priceToBase(price: string): string {
  return toBase(price);
}
