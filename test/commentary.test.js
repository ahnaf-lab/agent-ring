import { test } from 'node:test';
import assert from 'node:assert/strict';

import { punchName, narrateRound, narrateVerdict, narrateScorecard, narrateWinner } from '../src/commentary.js';
import { RUBRIC } from '../src/judge/rubric.js';

test('punchName cycles deterministically through a fixed list', () => {
  assert.equal(punchName(0), 'jab');
  assert.equal(punchName(1), 'cross');
  assert.equal(punchName(4), punchName(0));
});

test('narrateRound describes a successful tool call as a landed punch', () => {
  const round = { action: { type: 'tool_call', tool: 'max', args: { values: [1, 2] } }, observation: { ok: true, result: 2 } };
  const line = narrateRound('ReAct', 0, round);

  assert.match(line, /^Round 1: ReAct throws a jab/);
  assert.match(line, /max\({"values":\[1,2\]}\)/);
  assert.match(line, /connects for 2!$/);
});

test('narrateRound describes a failed tool call as a missed punch', () => {
  const round = { action: { type: 'tool_call', tool: 'bogus', args: {} }, observation: { ok: false, error: 'Unknown tool: bogus' } };
  const line = narrateRound('Plan-and-Execute', 1, round);

  assert.match(line, /^Round 2: Plan-and-Execute throws a cross/);
  assert.match(line, /misses! \(Unknown tool: bogus\)$/);
});

test('narrateVerdict reports a knockout for a done result', () => {
  const line = narrateVerdict('ReAct', { status: 'done', output: '18' });
  assert.match(line, /knockout with output 18/);
});

test('narrateVerdict reports a stopped fight for a failed result', () => {
  const line = narrateVerdict('ReAct', { status: 'failed', reason: 'Unknown tool: nope' });
  assert.match(line, /fight is stopped\. \(Unknown tool: nope\)/);
});

test('narrateVerdict reports no decision when steps run out', () => {
  const line = narrateVerdict('ReAct', { status: 'max_steps_exceeded' });
  assert.match(line, /no decision/);
});

test('narrateScorecard lists every rubric criterion and the weighted total', () => {
  const scorecard = {
    name: 'ReAct',
    scores: { correctness: 5, efficiency: 3, reliability: 5 },
    rationale: 'reached the right answer',
    total: 26,
    maxTotal: 30,
  };

  const text = narrateScorecard(scorecard, RUBRIC);

  assert.match(text, /^ReAct's scorecard — reached the right answer/);
  assert.match(text, /Correctness: 5\/5/);
  assert.match(text, /Efficiency: 3\/5/);
  assert.match(text, /Reliability: 5\/5/);
  assert.match(text, /total: 26\/30/);
});

test('narrateWinner announces the named winner', () => {
  assert.match(narrateWinner('ReAct'), /ReAct wins by judges' decision — knockout!/);
});

test('narrateWinner announces a split decision when there is no winner', () => {
  assert.match(narrateWinner(null), /split decision/);
});
