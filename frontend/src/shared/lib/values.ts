export const money = (n: number) => "£" + n.toFixed(2);
export function distance(a: readonly number[], b: readonly number[]) {
  return Math.min(
    2,
    Math.max(
      0,
      1 -
        a.reduce((s, x, i) => s + x * b[i], 0) /
          (Math.hypot(...a) * Math.hypot(...b)),
    ),
  );
}
export function xyz(fields: FormData) {
  const v = fields.getAll("xyz").map((x) =>
    typeof x === "string" && x.trim() !== "" ? Math.fround(Number(x)) : NaN,
  );
  if (v.length !== 3 || !v.every(Number.isFinite) || !v.some(Boolean))
    throw Error(
      "Enter three finite coordinates with at least one nonzero value.",
    );
  return v;
}
