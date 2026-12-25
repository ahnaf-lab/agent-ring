import { narrateRound, narrateVerdict, narrateScorecard, narrateWinner } from './commentary.js';
import { buildKnockoutFrames, buildScoreboard } from './verdict.js';

/**
 * Live-commentary renderer: takes the finished { name, result } transcript
 * for each contestant and narrates it round by round, boxing-sportscast
 * style, writing each line as it is produced rather than dumping the whole
 * transcript at once. `write` and `delayMs` are injectable so tests can
 * capture output synchronously with zero delay, while the real CLI (see
 * src/index.js) can pace the lines out for a "live" feel.
 */
export async function renderRace(task, raceResults, { write = (line) => process.stdout.write(line), delayMs = 0 } = {}) {
  await emit(write, delayMs, `Tonight's bout: ${task}\n`);

  for (const { name, result } of raceResults) {
    await renderContestant(name, result, write, delayMs);
  }

  await emit(write, delayMs, '\n-- judges\' scorecards --\n');
  for (const { name, result } of raceResults) {
    await emit(write, delayMs, `${name}: ${result.history.length} punch(es) thrown, ${result.status}\n`);
  }
}

/**
 * Live-commentary renderer for the judge's rubric scoring, paced out the
 * same way as renderRace: one contestant's scorecard at a time, then the
 * declared winner (or split decision) last.
 */
export async function renderJudgment({ scorecards, winner }, rubric, { write = (line) => process.stdout.write(line), delayMs = 0 } = {}) {
  await emit(write, delayMs, "\n-- judge's rubric scorecards --\n");
  for (const scorecard of scorecards) {
    await emit(write, delayMs, `${narrateScorecard(scorecard, rubric)}\n`);
  }
  await emit(write, delayMs, `\n${narrateWinner(winner)}\n`);
}

/**
 * Verdict screen: run after renderJudgment, once the rubric scorecards are
 * already on screen. Plays out a short knockout animation (or, on a split
 * decision, a trip to the scorecards instead) and then prints the final
 * scoreboard ranking every contestant by weighted total side by side.
 */
export async function renderVerdictScreen({ scorecards, winner }, rubric, { write = (line) => process.stdout.write(line), delayMs = 0 } = {}) {
  await emit(write, delayMs, '\n');
  for (const frame of buildKnockoutFrames(winner)) {
    await emit(write, delayMs, `${frame}\n`);
  }

  await emit(write, delayMs, '\n');
  for (const line of buildScoreboard(scorecards, rubric, winner)) {
    await emit(write, delayMs, `${line}\n`);
  }
}

async function renderContestant(name, result, write, delayMs) {
  await emit(write, delayMs, `\n-- ${name} enters the ring --\n`);
  for (let index = 0; index < result.history.length; index += 1) {
    await emit(write, delayMs, `${narrateRound(name, index, result.history[index])}\n`);
  }
  await emit(write, delayMs, `${narrateVerdict(name, result)}\n`);
}

async function emit(write, delayMs, line) {
  write(line);
  if (delayMs > 0) {
    await sleep(delayMs);
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
