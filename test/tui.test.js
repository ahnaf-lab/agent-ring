import { test } from 'node:test';
import assert from 'node:assert/strict';

import { renderRace, renderJudgment, renderVerdictScreen } from '../src/tui.js';
import { RUBRIC } from '../src/judge/rubric.js';

function buildResult(toolName) {
  return {
    status: 'done',
    output: '18',
    history: [
      { action: { type: 'tool_call', tool: toolName, args: { value: 9 } }, observation: { ok: true, result: 18 } },
    ],
  };
}

test('renderRace writes the task banner, one section per contestant, and a scorecard', async () => {
  const lines = [];
  const raceResults = [
    { name: 'ReAct', result: buildResult('double') },
    { name: 'Plan-and-Execute', result: buildResult('double') },
  ];

  await renderRace('double 9', raceResults, { write: (line) => lines.push(line) });
  const output = lines.join('');

  assert.match(output, /Tonight's bout: double 9/);
  assert.match(output, /-- ReAct enters the ring --/);
  assert.match(output, /-- Plan-and-Execute enters the ring --/);
  assert.match(output, /Round 1: ReAct throws a jab/);
  assert.match(output, /knockout with output 18/);
  assert.match(output, /judges' scorecards/);
  assert.match(output, /ReAct: 1 punch\(es\) thrown, done/);
});

test('renderRace emits lines in order: banner, then each contestant, then the scorecard', async () => {
  const lines = [];
  const raceResults = [{ name: 'ReAct', result: buildResult('double') }];

  await renderRace('double 9', raceResults, { write: (line) => lines.push(line) });

  const bannerIndex = lines.findIndex((line) => line.includes("Tonight's bout"));
  const ringIndex = lines.findIndex((line) => line.includes('enters the ring'));
  const scorecardIndex = lines.findIndex((line) => line.includes("scorecards"));

  assert.ok(bannerIndex < ringIndex);
  assert.ok(ringIndex < scorecardIndex);
});

test('renderRace defaults to no delay so it resolves immediately in tests', async () => {
  const lines = [];
  const start = Date.now();

  await renderRace('double 9', [{ name: 'ReAct', result: buildResult('double') }], { write: (line) => lines.push(line) });

  assert.ok(Date.now() - start < 100);
});

test('renderJudgment writes each scorecard then the declared winner', async () => {
  const lines = [];
  const scorecards = [
    { name: 'ReAct', scores: { correctness: 5, efficiency: 3, reliability: 5 }, rationale: 'slower', total: 26, maxTotal: 30 },
    { name: 'Plan-and-Execute', scores: { correctness: 5, efficiency: 5, reliability: 5 }, rationale: 'fastest', total: 30, maxTotal: 30 },
  ];

  await renderJudgment({ scorecards, winner: 'Plan-and-Execute' }, RUBRIC, { write: (line) => lines.push(line) });
  const output = lines.join('');

  assert.match(output, /rubric scorecards/);
  assert.match(output, /ReAct's scorecard — slower/);
  assert.match(output, /Plan-and-Execute's scorecard — fastest/);
  assert.match(output, /Plan-and-Execute wins by judges' decision — knockout!/);

  const reactIndex = lines.findIndex((line) => line.includes("ReAct's scorecard"));
  const winnerIndex = lines.findIndex((line) => line.includes('wins by'));
  assert.ok(reactIndex < winnerIndex);
});

test('renderJudgment reports a split decision when there is no winner', async () => {
  const lines = [];
  const scorecards = [
    { name: 'ReAct', scores: { correctness: 5, efficiency: 5, reliability: 5 }, rationale: 'tied', total: 30, maxTotal: 30 },
    { name: 'Plan-and-Execute', scores: { correctness: 5, efficiency: 5, reliability: 5 }, rationale: 'tied', total: 30, maxTotal: 30 },
  ];

  await renderJudgment({ scorecards, winner: null }, RUBRIC, { write: (line) => lines.push(line) });

  assert.match(lines.join(''), /split decision/);
});

test('renderVerdictScreen plays the knockout animation before the final scoreboard', async () => {
  const lines = [];
  const scorecards = [
    { name: 'ReAct', scores: { correctness: 5, efficiency: 3, reliability: 5 }, rationale: 'slower', total: 26, maxTotal: 30 },
    { name: 'Plan-and-Execute', scores: { correctness: 5, efficiency: 5, reliability: 5 }, rationale: 'fastest', total: 30, maxTotal: 30 },
  ];

  await renderVerdictScreen({ scorecards, winner: 'Plan-and-Execute' }, RUBRIC, { write: (line) => lines.push(line) });
  const output = lines.join('');

  assert.match(output, /K\.O\.!/);
  assert.match(output, /FINAL SCOREBOARD/);
  assert.match(output, /1st.*Plan-and-Execute/);

  const koIndex = lines.findIndex((line) => line.includes('K.O.!'));
  const scoreboardIndex = lines.findIndex((line) => line.includes('FINAL SCOREBOARD'));
  assert.ok(koIndex < scoreboardIndex);
});

test('renderVerdictScreen defaults to no delay so it resolves immediately in tests', async () => {
  const lines = [];
  const scorecards = [
    { name: 'ReAct', scores: { correctness: 5, efficiency: 5, reliability: 5 }, rationale: 'tied', total: 30, maxTotal: 30 },
    { name: 'Plan-and-Execute', scores: { correctness: 5, efficiency: 5, reliability: 5 }, rationale: 'tied', total: 30, maxTotal: 30 },
  ];
  const start = Date.now();

  await renderVerdictScreen({ scorecards, winner: null }, RUBRIC, { write: (line) => lines.push(line) });

  assert.ok(Date.now() - start < 100);
  assert.match(lines.join(''), /split decision/);
});
