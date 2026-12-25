import { FakeModel } from './providers/fakeModel.js';
import { CONTESTANTS } from './strategies/index.js';
import { FIXTURE_TASK, FIXTURE_VALUES, buildFixtureTools } from './fixtures/task.js';
import { renderRace } from './tui.js';

/**
 * Demo wiring: both contestants attempt the exact same fixed fixture task,
 * each driven by its own scripted fake model. The scripts differ because the
 * two strategies expect different action shapes from the model (ReAct asks
 * for one tool call at a time; plan-and-execute asks for a whole plan), but
 * both are deterministic stand-ins for a real model that would reason its
 * way to the same two tool calls.
 */
function buildReactModel() {
  return new FakeModel([
    { type: 'tool_call', tool: 'max', args: { values: FIXTURE_VALUES } },
    { type: 'tool_call', tool: 'double', args: { value: Math.max(...FIXTURE_VALUES) } },
    { type: 'final', output: String(Math.max(...FIXTURE_VALUES) * 2) },
  ]);
}

function buildPlanAndExecuteModel() {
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

export async function runRace({ delayMs = 0 } = {}) {
  const raceResults = [];

  for (const contestant of CONTESTANTS) {
    const model = MODEL_BUILDERS[contestant.name]();
    const result = await contestant.run({ model, tools: buildFixtureTools(), task: FIXTURE_TASK });
    raceResults.push({ name: contestant.name, result });
  }

  await renderRace(FIXTURE_TASK, raceResults, { delayMs });

  return raceResults.map(({ name, result }) => ({ name, rounds: result.history.length, status: result.status }));
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const delayMs = process.env.AGENT_RING_FAST ? 0 : 150;
  runRace({ delayMs });
}
