import { weightedTotal } from './rubric.js';

/**
 * Scores every contestant's finished transcript against the shared rubric
 * using the given judge, then declares a knockout winner.
 *
 * The judge is only ever addressed through its score(context) interface, so
 * this function works identically against the deterministic FakeJudge (for
 * tests) or a real LLM judge (later milestones) — exactly the same relation
 * runAgentLoop has to Provider.
 */
export function scoreMatch({ task, rubric, judge, raceResults }) {
  const scorecards = raceResults.map(({ name, result }) => {
    const verdict = judge.score({ task, rubric, contestant: name, transcript: result });
    const { total, maxTotal } = weightedTotal(rubric, verdict.scores);
    return { name, scores: verdict.scores, rationale: verdict.rationale, total, maxTotal };
  });

  return { scorecards, winner: declareWinner(scorecards) };
}

/**
 * Highest weighted total wins; an exact tie for first is a split decision —
 * no knockout winner — rather than an arbitrary pick by array order.
 */
function declareWinner(scorecards) {
  if (scorecards.length === 0) {
    return null;
  }
  const [best, secondBest] = [...scorecards].sort((a, b) => b.total - a.total);
  if (secondBest && secondBest.total === best.total) {
    return null;
  }
  return best.name;
}
