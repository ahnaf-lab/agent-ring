import { createTool } from '../tools.js';

/**
 * The one fixed task every contestant strategy is judged against. Keeping it
 * here (rather than inline in each demo/test) is what makes the comparison
 * fair: both strategies see the identical task description and tool set.
 */
export const FIXTURE_TASK = 'Find the maximum of [3, 7, 2, 9, 4], then double it.';
export const FIXTURE_VALUES = [3, 7, 2, 9, 4];
export const FIXTURE_EXPECTED_OUTPUT = '18';

export function buildFixtureTools() {
  const max = createTool(
    'max',
    'Return the maximum number in a list of numbers',
    ({ values }) => Math.max(...values),
  );
  const double = createTool('double', 'Double a number', ({ value }) => value * 2);
  return [max, double];
}
