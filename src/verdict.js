/**
 * Pure line-builders for the post-judgment verdict screen: a short knockout
 * animation (paced out frame by frame by src/tui.js, the same way
 * src/commentary.js's lines are) followed by a final scoreboard that ranks
 * every contestant by weighted total rather than just restating each
 * scorecard on its own, like src/commentary.js's narrateScorecard already
 * does.
 *
 * Kept separate from commentary.js because these are about the *match*
 * (ranking across contestants) rather than about one contestant's round-by-
 * round transcript.
 */

/**
 * A few frames of suspense-building text that end either in a knockout
 * ("K.O.!") naming the winner, or in a trip to the scorecards when
 * scoreMatch declared no winner (an exact tie).
 */
export function buildKnockoutFrames(winner) {
  if (!winner) {
    return [
      'The bell rings for the final time...',
      'Both fighters are still on their feet — no knockout.',
      "It's going to a split decision.",
    ];
  }
  return [
    'The bell rings for the final time...',
    `${winner} winds up...`,
    'K...',
    'K.O...',
    'K.O.!',
    `${winner} scores the knockout!`,
  ];
}

const ORDINAL_SUFFIXES = { 1: 'st', 2: 'nd', 3: 'rd' };

function ordinal(n) {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) {
    return `${n}th`;
  }
  return `${n}${ORDINAL_SUFFIXES[n % 10] ?? 'th'}`;
}

/**
 * Ranks scorecards by weighted total, highest first, using dense
 * competition ranking: equal totals share a rank (e.g. 1st, 1st, 3rd)
 * instead of being split apart by array order.
 */
function rankScorecards(scorecards) {
  const sorted = [...scorecards].sort((a, b) => b.total - a.total);
  let rank = 0;
  return sorted.map((card, index) => {
    if (index === 0 || card.total !== sorted[index - 1].total) {
      rank = index + 1;
    }
    return { ...card, rank };
  });
}

/**
 * Renders the final scoreboard as plain-text table lines: one row per
 * contestant, ranked by weighted total, with every rubric criterion as its
 * own column so the two contestants' scores are easy to compare side by
 * side. The declared winner's row (if any) is marked with a trailing `*`.
 */
export function buildScoreboard(scorecards, rubric, winner) {
  const ranked = rankScorecards(scorecards);
  const nameWidth = Math.max('Contestant'.length, ...ranked.map((card) => card.name.length));

  const header = ['Rank', 'Contestant'.padEnd(nameWidth), ...rubric.map((c) => c.label), 'Total'].join('  ');
  const lines = ['=== FINAL SCOREBOARD ===', header];

  for (const card of ranked) {
    const row = [
      ordinal(card.rank).padEnd(4),
      card.name.padEnd(nameWidth),
      ...rubric.map((c) => `${card.scores[c.key]}/${c.maxScore}`),
      `${card.total}/${card.maxTotal}`,
    ].join('  ');
    lines.push(card.name === winner ? `${row}  *` : row);
  }

  return lines;
}
