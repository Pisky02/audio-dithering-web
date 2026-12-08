export type DitherType = "none" | "rpdf" | "tpdf";

function rpdf(): number {
  return Math.random() - 0.5;
}

export function dither(type: DitherType, LSB: number): number {
  switch (type) {
    case "rpdf":
      return rpdf() * LSB;
    case "tpdf":
      // Součet dvou nezávislých rovnoměrných hodnot vytvoří trojúhelníkové rozdělení.
      return (rpdf() + rpdf()) * LSB;
    default:
      return 0;
  }
}
