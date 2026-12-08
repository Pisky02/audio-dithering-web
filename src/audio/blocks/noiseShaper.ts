export type NoiseShapingType =
  | "none"
  | "first-order"
  | "second-order"
  | "psychoacoustic";

export function noiseShaping(
  type: NoiseShapingType,
  errorHistory: readonly number[],
): number {
  // Historie je od nejnovější po nejstarší vzorek; režimy na ni aplikují zpětnovazební filtr.
  const e1 = errorHistory[0] ?? 0;
  const e2 = errorHistory[1] ?? 0;
  const e3 = errorHistory[2] ?? 0;

  switch (type) {
    case "first-order":
      return e1;

    case "second-order":
      return 2 * e1 - e2;

    case "psychoacoustic":
      return 1.623 * e1 - 0.982 * e2 + 0.109 * e3;

    default:
      return 0;
  }
}
