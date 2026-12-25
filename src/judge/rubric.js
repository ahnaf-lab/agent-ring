/**
 * The fixed rubric every contestant's final transcript is scored against.
 *
 * Each criterion carries a `weight` (how much it counts toward the total) and
 * a `maxScore` (the scale the judge rates it on, 0..maxScore). Keeping the
 * rubric as data — rather than scattering magic numbers through the judge —
 * is what lets both the fake judge (this milestone) and a future real judge
 * be handed the exact same rubric and be scored by the same math.
 */
export const RUBRIC = [
  {
    key: 'correctness',
    label: 'Correctness',
    weight: 3,
    maxScore: 5,
    description: 'Did the final output actually solve the stated task?',
  },
  {
    key: 'efficiency',
    label: 'Efficiency',
    weight: 2,
    maxScore: 5,
    description: 'Did the contestant reach the result without wasted steps?',
  },
  {
    key: 'reliability',
    label: 'Reliability',
    weight: 1,
    maxScore: 5,
    description: 'Did the contestant avoid failed tool calls and retries?',
  },
];

/**
 * Reduces a judge's per-criterion scores for one transcript into a single
 * weighted total, validating each score against the rubric's declared scale
 * as it goes (so a judge — fake or real — can't silently award 11/5).
 */
export function weightedTotal(rubric, scores) {
  let total = 0;
  let maxTotal = 0;

  for (const criterion of rubric) {
    const score = scores[criterion.key];
    if (typeof score !== 'number' || Number.isNaN(score) || score < 0 || score > criterion.maxScore) {
      throw new Error(`Score for "${criterion.key}" must be a number between 0 and ${criterion.maxScore}`);
    }
    total += score * criterion.weight;
    maxTotal += criterion.maxScore * criterion.weight;
  }

  return { total, maxTotal };
}
