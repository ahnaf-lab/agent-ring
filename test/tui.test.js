import { test } from 'node:test';
import assert from 'node:assert/strict';

import { renderRace } from '../src/tui.js';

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
