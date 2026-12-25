import { FakeModel } from './providers/fakeModel.js';
import { CONTESTANTS } from './strategies/index.js';
import { FIXTURE_TASK, FIXTURE_VALUES, buildFixtureTools } from './fixtures/task.js';
import { renderRace, renderJudgment, renderVerdictScreen } from './tui.js';
import { FakeJudge, RUBRIC, scoreMatch } from './judge/index.js';

/**
 * Demo wiring: both contestants attempt the exact same fixed fixture task,
 * each driven by its own scripted fake model. The scripts differ because the
 * two strategies expect different action shapes from the model (ReAct asks
 * for one tool call at a time; plan-and-execute asks for a whole plan), but
 * both are deterministic stand-ins for a real model that would reason its
 * way to the same two tool calls.
 */
export function buildReactModel() {
  return new FakeModel([
    { type: 'tool_call', tool: 'max', args: { values: FIXTURE_VALUES } },
    { type: 'tool_call', tool: 'double', args: { value: Math.max(...FIXTURE_VALUES) } },
    { type: 'final', output: String(Math.max(...FIXTURE_VALUES) * 2) },
  ]);
}

export function buildPlanAndExecuteModel() {
  return new FakeModel(
    new Map([
      [
        0,
        {
          type: 'plan',
          steps: [
            { tool: 'max', args: { values: FIXTURE_VALUES } },
            { tool: 'double', args: { value: Math.max(...FIXTURE_VALUES) } },
          ],
        },
      ],
      [2, { type: 'final', output: String(Math.max(...FIXTURE_VALUES) * 2) }],
    ]),
  );
}

const MODEL_BUILDERS = {
  ReAct: buildReactModel,
  'Plan-and-Execute': buildPlanAndExecuteModel,
};

/**
 * Recorded fake-judge output: what a real LLM judge would be expected to
 * return after reading the rubric and each contestant's transcript. Both
 * contestants reach the correct answer, but ReAct needed three separate
 * model decisions for a two-step task (one per tool call, plus the final),
 * while Plan-and-Execute committed to the whole plan in a single decision —
 * which is what the recorded efficiency scores below reflect.
 */
export function buildFixtureJudge() {
  return new FakeJudge(
    new Map([
      [
        'ReAct',
        {
          scores: { correctness: 5, efficiency: 3, reliability: 5 },
          rationale: 'reached the correct answer, but needed a separate decision for every single tool call',
        },
      ],
      [
        'Plan-and-Execute',
        {
          scores: { correctness: 5, efficiency: 5, reliability: 5 },
          rationale: 'reached the correct answer by committing to the whole plan in one decision',
        },
      ],
    ]),
  );
}

/**
 * `write` defaults to process.stdout.write (via tui.js) for the real CLI, but
 * can be overridden so a test can capture the exact text of a full race —
 * commentary, judgment, and verdict screen — in one deterministic string,
 * since every model, tool, and judge involved is a scripted fake.
 */
export async function runRace({ delayMs = 0, write } = {}) {
  const raceResults = [];

  for (const contestant of CONTESTANTS) {
    const model = MODEL_BUILDERS[contestant.name]();
    const result = await contestant.run({ model, tools: buildFixtureTools(), task: FIXTURE_TASK });
    raceResults.push({ name: contestant.name, result });
  }

  const renderOptions = write ? { delayMs, write } : { delayMs };

  await renderRace(FIXTURE_TASK, raceResults, renderOptions);

  const judgment = scoreMatch({ task: FIXTURE_TASK, rubric: RUBRIC, judge: buildFixtureJudge(), raceResults });
  await renderJudgment(judgment, RUBRIC, renderOptions);
  await renderVerdictScreen(judgment, RUBRIC, renderOptions);

  return {
    results: raceResults.map(({ name, result }) => ({ name, rounds: result.history.length, status: result.status })),
    judgment,
  };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const delayMs = process.env.AGENT_RING_FAST ? 0 : 150;
  runRace({ delayMs });
}
