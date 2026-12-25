import { test } from 'node:test';
import assert from 'node:assert/strict';

import { JudgeProvider } from '../src/judge/provider.js';
import { FakeJudge } from '../src/judge/fakeJudge.js';
import { RUBRIC, weightedTotal } from '../src/judge/rubric.js';
import { scoreMatch } from '../src/judge/scoreMatch.js';

test('JudgeProvider.score throws, forcing subclasses to implement it', () => {
  assert.throws(() => new JudgeProvider().score({}), /must be implemented/);
});

test('FakeJudge rejects an empty or non-Map recordedVerdicts argument', () => {
  assert.throws(() => new FakeJudge(new Map()), /non-empty recordedVerdicts Map/);
  assert.throws(() => new FakeJudge([]), /non-empty recordedVerdicts Map/);
});

test('FakeJudge returns the exact recorded verdict for a known contestant', () => {
  const verdict = { scores: { correctness: 5, efficiency: 4, reliability: 5 }, rationale: 'solid run' };
  const judge = new FakeJudge(new Map([['ReAct', verdict]]));

  assert.equal(judge.score({ contestant: 'ReAct' }), verdict);
});

test('FakeJudge throws for a contestant with no recorded verdict', () => {
  const judge = new FakeJudge(new Map([['ReAct', { scores: {}, rationale: '' }]]));
  assert.throws(() => judge.score({ contestant: 'Mystery' }), /no recorded verdict for contestant "Mystery"/);
});

test('weightedTotal sums weight * score across the rubric', () => {
  const { total, maxTotal } = weightedTotal(RUBRIC, { correctness: 5, efficiency: 5, reliability: 5 });
  // correctness weight 3 + efficiency weight 2 + reliability weight 1, all maxed at 5
  assert.equal(total, 5 * 3 + 5 * 2 + 5 * 1);
  assert.equal(maxTotal, total);
});

test('weightedTotal rejects a score outside the criterion scale', () => {
  assert.throws(
    () => weightedTotal(RUBRIC, { correctness: 11, efficiency: 5, reliability: 5 }),
    /Score for "correctness" must be a number between 0 and 5/,
  );
});

function buildRaceResults() {
  return [
    { name: 'ReAct', result: { status: 'done', output: '18', history: [] } },
    { name: 'Plan-and-Execute', result: { status: 'done', output: '18', history: [] } },
  ];
}

test('scoreMatch declares the higher-scoring contestant the winner', () => {
  const judge = new FakeJudge(
    new Map([
      ['ReAct', { scores: { correctness: 5, efficiency: 3, reliability: 5 }, rationale: 'slower' }],
      ['Plan-and-Execute', { scores: { correctness: 5, efficiency: 5, reliability: 5 }, rationale: 'fastest' }],
    ]),
  );

  const { scorecards, winner } = scoreMatch({ task: 'demo', rubric: RUBRIC, judge, raceResults: buildRaceResults() });

  assert.equal(winner, 'Plan-and-Execute');
  assert.equal(scorecards.length, 2);
  const reactCard = scorecards.find((card) => card.name === 'ReAct');
  assert.equal(reactCard.total, 5 * 3 + 3 * 2 + 5 * 1);
  assert.equal(reactCard.maxTotal, 30);
});

test('scoreMatch returns null winner on an exact tie (split decision)', () => {
  const tiedVerdict = { scores: { correctness: 5, efficiency: 5, reliability: 5 }, rationale: 'tied' };
  const judge = new FakeJudge(new Map([['ReAct', tiedVerdict], ['Plan-and-Execute', tiedVerdict]]));

  const { winner } = scoreMatch({ task: 'demo', rubric: RUBRIC, judge, raceResults: buildRaceResults() });

  assert.equal(winner, null);
});
