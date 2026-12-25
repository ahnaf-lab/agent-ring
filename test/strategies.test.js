import { test } from 'node:test';
import assert from 'node:assert/strict';

import { runReactStrategy } from '../src/strategies/react.js';
import { runPlanAndExecuteStrategy } from '../src/strategies/planAndExecute.js';
import { FakeModel } from '../src/providers/fakeModel.js';
import { createTool } from '../src/tools.js';
import { FIXTURE_TASK, FIXTURE_VALUES, FIXTURE_EXPECTED_OUTPUT, buildFixtureTools } from '../src/fixtures/task.js';

function buildTools() {
  return [
    createTool('add', 'Add two numbers', ({ a, b }) => a + b),
    createTool('multiply', 'Multiply two numbers', ({ a, b }) => a * b),
  ];
}

test('runPlanAndExecuteStrategy executes a whole plan, then finalizes', async () => {
  const model = new FakeModel(
    new Map([
      [
        0,
        {
          type: 'plan',
          steps: [
            { tool: 'add', args: { a: 2, b: 3 } },
            { tool: 'multiply', args: { a: 5, b: 4 } },
          ],
        },
      ],
      [2, { type: 'final', output: '20' }],
    ]),
  );

  const result = await runPlanAndExecuteStrategy({ model, tools: buildTools(), task: 'compute' });

  assert.equal(result.status, 'done');
  assert.equal(result.output, '20');
  assert.equal(result.history.length, 2);
  assert.equal(result.history[0].observation.result, 5);
  assert.equal(result.history[1].observation.result, 20);
});

test('runPlanAndExecuteStrategy abandons a failed plan and executes the replan', async () => {
  const model = new FakeModel([
    {
      type: 'plan',
      steps: [
        { tool: 'subtract', args: {} },
        { tool: 'multiply', args: { a: 5, b: 4 } },
      ],
    },
    { type: 'plan', steps: [{ tool: 'add', args: { a: 2, b: 3 } }] },
    { type: 'final', output: '5' },
  ]);

  const result = await runPlanAndExecuteStrategy({ model, tools: buildTools(), task: 'compute', maxRetries: 1 });

  assert.equal(result.status, 'done');
  assert.equal(result.output, '5');
  // The failed 'subtract' step is recorded, then the replanned 'add' step —
  // the unreached 'multiply' step from the abandoned plan is never run.
  assert.equal(result.history.length, 2);
  assert.equal(result.history[0].observation.ok, false);
  assert.equal(result.history[1].observation.result, 5);
});

test('runPlanAndExecuteStrategy fails once maxRetries is exceeded', async () => {
  const model = new FakeModel([
    { type: 'plan', steps: [{ tool: 'subtract', args: {} }] },
    { type: 'plan', steps: [{ tool: 'divide', args: {} }] },
    { type: 'final', output: 'unreachable' },
  ]);

  const result = await runPlanAndExecuteStrategy({ model, tools: buildTools(), task: 'compute', maxRetries: 1 });

  assert.equal(result.status, 'failed');
  assert.equal(result.reason, 'Unknown tool: divide');
});

test('runPlanAndExecuteStrategy rejects an empty plan', async () => {
  const model = new FakeModel([{ type: 'plan', steps: [] }]);

  await assert.rejects(
    () => runPlanAndExecuteStrategy({ model, tools: buildTools(), task: 'compute' }),
    /non-empty steps array/,
  );
});

test('ReAct and Plan-and-Execute both solve the same fixed fixture task', async () => {
  const maxOfFixture = Math.max(...FIXTURE_VALUES);

  const reactModel = new FakeModel([
    { type: 'tool_call', tool: 'max', args: { values: FIXTURE_VALUES } },
    { type: 'tool_call', tool: 'double', args: { value: maxOfFixture } },
    { type: 'final', output: FIXTURE_EXPECTED_OUTPUT },
  ]);
  const planModel = new FakeModel(
    new Map([
      [
        0,
        {
          type: 'plan',
          steps: [
            { tool: 'max', args: { values: FIXTURE_VALUES } },
            { tool: 'double', args: { value: maxOfFixture } },
          ],
        },
      ],
      [2, { type: 'final', output: FIXTURE_EXPECTED_OUTPUT }],
    ]),
  );

  const reactResult = await runReactStrategy({ model: reactModel, tools: buildFixtureTools(), task: FIXTURE_TASK });
  const planResult = await runPlanAndExecuteStrategy({
    model: planModel,
    tools: buildFixtureTools(),
    task: FIXTURE_TASK,
  });

  assert.equal(reactResult.status, 'done');
  assert.equal(planResult.status, 'done');
  assert.equal(reactResult.output, FIXTURE_EXPECTED_OUTPUT);
  assert.equal(planResult.output, FIXTURE_EXPECTED_OUTPUT);
});
