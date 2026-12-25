import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { runRace } from '../src/index.js';

/**
 * End-to-end snapshot test: runs the exact same wiring src/index.js's CLI
 * entry point runs — both contestants against their scripted fake models,
 * scored by the fixture fake judge — and checks the full rendered transcript
 * character-for-character against a checked-in golden file, plus the exact
 * verdict numbers. Every earlier test only spot-checks fragments of this
 * output with assert.match(); this is the one place the whole pipeline is
 * pinned exactly, so a change that reorders lines, renumbers rounds, or
 * shifts a score is caught even if no individual fragment check would catch
 * it. Nothing here is random: the fake model, fake judge, and fixture task
 * are all fixed inputs, so the output is byte-identical on every run.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SNAPSHOT_PATH = path.join(__dirname, 'fixtures', 'race.snapshot.txt');

async function captureRace() {
  const lines = [];
  const { judgment, results } = await runRace({ delayMs: 0, write: (line) => lines.push(line) });
  return { output: lines.join(''), judgment, results };
}

test('runRace renders the exact commentary transcript pinned in the golden snapshot', async () => {
  const expected = readFileSync(SNAPSHOT_PATH, 'utf8');
  const { output } = await captureRace();

  assert.equal(output, expected);
});

test('runRace declares the exact same verdict every run (deterministic fixture, no live model)', async () => {
  const first = await captureRace();
  const second = await captureRace();

  assert.equal(first.output, second.output);
  assert.deepEqual(first.judgment, second.judgment);

  assert.equal(first.judgment.winner, 'Plan-and-Execute');
  assert.deepEqual(
    first.judgment.scorecards.map(({ name, total, maxTotal }) => ({ name, total, maxTotal })),
    [
      { name: 'ReAct', total: 26, maxTotal: 30 },
      { name: 'Plan-and-Execute', total: 30, maxTotal: 30 },
    ],
  );
});

test('runRace resolves both contestants to the correct fixture answer in exactly two rounds', async () => {
  const { results } = await captureRace();

  assert.deepEqual(results, [
    { name: 'ReAct', rounds: 2, status: 'done' },
    { name: 'Plan-and-Execute', rounds: 2, status: 'done' },
  ]);
});
