function clamp(value: number, LSB: number): number {
  // Zachová úrovně v podepsaném normalizovaném rozsahu kvantizéru.
  return Math.min(Math.max(value, -1), 1 - LSB);
}

export function quantize(sample: number, LSB: number): number {
  // Zaokrouhlí na nejbližší kvantizační úroveň a omezí výsledek na reprezentovatelný rozsah.
  return clamp(LSB * Math.floor(sample / LSB + 0.5), LSB);
}
