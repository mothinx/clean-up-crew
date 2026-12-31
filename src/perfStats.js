/** Budget d'une frame à 120 images par seconde. */
export const BUDGET_MS = 1000 / 120;

/** Résume une série de durées en ms, ou renvoie null s'il n'y a rien à résumer. */
export function summarize(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const at = (part) => sorted[Math.min(sorted.length - 1, Math.floor(part * sorted.length))];
  return {
    median: at(0.5),
    p95: at(0.95),
    mean: sorted.reduce((sum, value) => sum + value, 0) / sorted.length,
    max: sorted.at(-1),
    overBudget: sorted.filter((value) => value > BUDGET_MS).length,
    count: sorted.length,
  };
}
