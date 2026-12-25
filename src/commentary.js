/**
 * Turns a contestant's raw tool-call history into boxing commentary lines.
 *
 * Every history entry produced by either strategy (ReAct or Plan-and-Execute)
 * has the same shape by the time it reaches here — { action: { type:
 * 'tool_call', tool, args }, observation } — because planAndExecute.js
 * unrolls its 'plan' actions into individual tool_call entries as it executes
 * them (see src/strategies/planAndExecute.js). That lets this module treat
 * "one history entry" and "one punch" as the same thing, regardless of which
 * strategy produced it.
 */

const PUNCHES = ['jab', 'cross', 'hook', 'uppercut'];

export function punchName(roundIndex) {
  return PUNCHES[roundIndex % PUNCHES.length];
}

export function narrateRound(contestantName, roundIndex, round) {
  const { action, observation } = round;
  const move = `${action.tool}(${JSON.stringify(action.args)})`;
  const punch = punchName(roundIndex);
  const label = `Round ${roundIndex + 1}`;

  if (observation.ok) {
    return `${label}: ${contestantName} throws a ${punch} — ${move} connects for ${JSON.stringify(observation.result)}!`;
  }
  return `${label}: ${contestantName} throws a ${punch} — ${move} misses! (${observation.error})`;
}

export function narrateVerdict(contestantName, result) {
  if (result.status === 'done') {
    return `${contestantName} lands the finishing blow — knockout with output ${result.output}!`;
  }
  if (result.status === 'failed') {
    return `${contestantName} can't continue — the fight is stopped. (${result.reason})`;
  }
  return `${contestantName} is still standing when the bell rings — no decision.`;
}

/**
 * Renders one contestant's rubric scorecard — the judge's recorded verdict,
 * reduced to a weighted total by src/judge/rubric.js — as a block of lines:
 * one per criterion, then the weighted total.
 */
export function narrateScorecard(scorecard, rubric) {
  const lines = [`${scorecard.name}'s scorecard — ${scorecard.rationale}`];
  for (const criterion of rubric) {
    lines.push(`  ${criterion.label}: ${scorecard.scores[criterion.key]}/${criterion.maxScore}`);
  }
  lines.push(`  total: ${scorecard.total}/${scorecard.maxTotal}`);
  return lines.join('\n');
}

export function narrateWinner(winner) {
  if (!winner) {
    return "It's a split decision — the judges can't separate them, no knockout winner tonight.";
  }
  return `${winner} wins by judges' decision — knockout!`;
}
