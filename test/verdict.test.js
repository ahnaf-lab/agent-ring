import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildKnockoutFrames, buildScoreboard } from '../src/verdict.js';
import { RUBRIC } from '../src/judge/rubric.js';

test('buildKnockoutFrames builds up to a knockout naming the winner', () => {
  const frames = buildKnockoutFrames('Plan-and-Execute');

  assert.ok(frames.some((frame) => frame.includes('Plan-and-Execute')));
  assert.equal(frames.at(-1), 'Plan-and-Execute scores the knockout!');
  assert.ok(frames.includes('K.O.!'));
});

test('buildKnockoutFrames reports a split decision instead of a knockout when there is no winner', () => {
  const frames = buildKnockoutFrames(null);

  assert.ok(frames.some((frame) => frame.includes('split decision')));
  assert.ok(!frames.some((frame) => frame.includes('K.O.')));
});

function buildScorecards() {
  return [
    { name: 'ReAct', scores: { correctness: 5, efficiency: 3, reliability: 5 }, rationale: 'slower', total: 26, maxTotal: 30 },
    { name: 'Plan-and-Execute', scores: { correctness: 5, efficiency: 5, reliability: 5 }, rationale: 'fastest', total: 30, maxTotal: 30 },
  ];
}

test('buildScoreboard ranks contestants by weighted total, highest first', () => {
  const lines = buildScoreboard(buildScorecards(), RUBRIC, 'Plan-and-Execute');

  const planIndex = lines.findIndex((line) => line.includes('Plan-and-Execute'));
  const reactIndex = lines.findIndex((line) => line.includes('ReAct'));
  assert.ok(planIndex < reactIndex, 'higher-scoring contestant should be listed first');
  assert.ok(lines[planIndex].startsWith('1st'));
  assert.ok(lines[reactIndex].startsWith('2nd'));
});

test('buildScoreboard marks the declared winner and includes every rubric criterion', () => {
  const lines = buildScoreboard(buildScorecards(), RUBRIC, 'Plan-and-Execute');

  const winnerLine = lines.find((line) => line.includes('Plan-and-Execute') && line.includes('30/30'));
  assert.ok(winnerLine.trim().endsWith('*'));

  const loserLine = lines.find((line) => line.includes('ReAct'));
  assert.ok(!loserLine.trim().endsWith('*'));

  for (const criterion of RUBRIC) {
    assert.ok(lines.some((line) => line.includes(criterion.label)));
  }
});

test('buildScoreboard gives tied contestants the same rank', () => {
  const tied = [
    { name: 'ReAct', scores: { correctness: 5, efficiency: 5, reliability: 5 }, rationale: 'tied', total: 30, maxTotal: 30 },
    { name: 'Plan-and-Execute', scores: { correctness: 5, efficiency: 5, reliability: 5 }, rationale: 'tied', total: 30, maxTotal: 30 },
  ];

  const lines = buildScoreboard(tied, RUBRIC, null);
  const dataRows = lines.filter((line) => line.startsWith('1st'));

  assert.equal(dataRows.length, 2);
  assert.ok(!lines.some((line) => line.trim().endsWith('*')));
});
