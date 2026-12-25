import { FakeModel } from './providers/fakeModel.js';
import { CONTESTANTS } from './strategies/index.js';
import { FIXTURE_TASK, FIXTURE_VALUES, buildFixtureTools } from './fixtures/task.js';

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

function formatRound(index, { action, observation }) {
  const label = action.type === 'tool_call' ? `${action.tool}(${JSON.stringify(action.args)})` : action.type;
  const outcome = observation.ok ? JSON.stringify(observation.result) : `error: ${observation.error}`;
  return `round ${index + 1}: ${label} -> ${outcome}`;
}

export async function runRace() {
  console.log(`task: ${FIXTURE_TASK}`);
  const results = [];

  for (const contestant of CONTESTANTS) {
    const model = MODEL_BUILDERS[contestant.name]();
    const result = await contestant.run({ model, tools: buildFixtureTools(), task: FIXTURE_TASK });

    console.log(`\n-- ${contestant.name} --`);
    result.history.forEach((round, index) => console.log(formatRound(index, round)));
    console.log(`status: ${result.status}${result.output !== undefined ? `, output: ${result.output}` : ''}`);

    results.push({ name: contestant.name, rounds: result.history.length, status: result.status });
  }

  console.log('\n-- summary --');
  for (const { name, rounds, status } of results) {
    console.log(`${name}: ${rounds} tool call(s), status ${status}`);
  }

  return results;
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  runRace();
}
