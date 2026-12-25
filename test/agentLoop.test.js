import { test } from 'node:test';
import assert from 'node:assert/strict';

import { runAgentLoop } from '../src/agentLoop.js';
import { FakeModel } from '../src/providers/fakeModel.js';
import { createTool } from '../src/tools.js';

function buildTools() {
  return [
    createTool('add', 'Add two numbers', ({ a, b }) => a + b),
    createTool('multiply', 'Multiply two numbers', ({ a, b }) => a * b),
  ];
}

test('FakeModel is deterministic for the same history length', () => {
  const model = new FakeModel([
    { type: 'tool_call', tool: 'add', args: { a: 1, b: 1 } },
    { type: 'final', output: '2' },
  ]);
  const context = { task: 't', tools: [], history: [] };

  const first = model.generate(context);
  const second = model.generate(context);

  assert.deepEqual(first, second);
  assert.equal(first.tool, 'add');
});

test('FakeModel also accepts a Map script keyed by history.length', () => {
  const model = new FakeModel(
    new Map([
      [0, { type: 'tool_call', tool: 'add', args: { a: 1, b: 1 } }],
      [1, { type: 'final', output: '2' }],
    ]),
  );

  const first = model.generate({ task: 't', tools: [], history: [] });
  const second = model.generate({ task: 't', tools: [], history: [{}] });

  assert.equal(first.tool, 'add');
  assert.equal(second.type, 'final');
});

test('runAgentLoop completes a successful plan/act/observe sequence', async () => {
  const model = new FakeModel([
    { type: 'tool_call', tool: 'add', args: { a: 2, b: 3 } },
    { type: 'tool_call', tool: 'multiply', args: { a: 5, b: 4 } },
    { type: 'final', output: '20' },
  ]);

  const result = await runAgentLoop({ model, tools: buildTools(), task: 'compute' });

  assert.equal(result.status, 'done');
  assert.equal(result.output, '20');
  assert.equal(result.history.length, 2);
  assert.equal(result.history[0].observation.result, 5);
  assert.equal(result.history[1].observation.result, 20);
});

test('runAgentLoop retries after a failed tool call and still succeeds', async () => {
  const model = new FakeModel([
    { type: 'tool_call', tool: 'subtract', args: { a: 2, b: 3 } },
    { type: 'tool_call', tool: 'add', args: { a: 2, b: 3 } },
    { type: 'final', output: '5' },
  ]);

  const result = await runAgentLoop({ model, tools: buildTools(), task: 'compute', maxRetries: 1 });

  assert.equal(result.status, 'done');
  assert.equal(result.history[0].observation.ok, false);
  assert.match(result.history[0].observation.error, /Unknown tool/);
  assert.equal(result.history[1].observation.result, 5);
});

test('runAgentLoop fails once maxRetries is exceeded', async () => {
  const model = new FakeModel([
    { type: 'tool_call', tool: 'subtract', args: {} },
    { type: 'tool_call', tool: 'divide', args: {} },
    { type: 'final', output: 'unreachable' },
  ]);

  const result = await runAgentLoop({ model, tools: buildTools(), task: 'compute', maxRetries: 1 });

  assert.equal(result.status, 'failed');
  assert.equal(result.reason, 'Unknown tool: divide');
  assert.equal(result.history.length, 2);
});

test('runAgentLoop stops at max_steps_exceeded if the model never finalizes', async () => {
  const model = new FakeModel([
    { type: 'tool_call', tool: 'add', args: { a: 1, b: 1 } },
    { type: 'tool_call', tool: 'add', args: { a: 1, b: 1 } },
  ]);

  const result = await runAgentLoop({ model, tools: buildTools(), task: 'compute', maxSteps: 2 });

  assert.equal(result.status, 'max_steps_exceeded');
  assert.equal(result.history.length, 2);
});

test('a tool that throws is observed as a failure, not an uncaught error', async () => {
  const flaky = createTool('flaky', 'Always throws', () => {
    throw new Error('boom');
  });
  const model = new FakeModel([
    { type: 'tool_call', tool: 'flaky', args: {} },
    { type: 'final', output: 'done anyway' },
  ]);

  const result = await runAgentLoop({ model, tools: [flaky], task: 'compute', maxRetries: 1 });

  assert.equal(result.history[0].observation.ok, false);
  assert.equal(result.history[0].observation.error, 'boom');
  assert.equal(result.status, 'done');
});
