import { runAgentLoop } from './agentLoop.js';
import { FakeModel } from './providers/fakeModel.js';
import { createTool } from './tools.js';

/**
 * Demo wiring: a fixed arithmetic task, two tools, and a scripted fake model
 * that deliberately calls an unknown tool first so the retry path runs too.
 * This is the smallest end-to-end exercise of plan/act/observe/retry.
 */
function buildDemoTools() {
  const add = createTool('add', 'Add two numbers', ({ a, b }) => a + b);
  const multiply = createTool('multiply', 'Multiply two numbers', ({ a, b }) => a * b);
  return [add, multiply];
}

function buildDemoModel() {
  return new FakeModel([
    { type: 'tool_call', tool: 'subtract', args: { a: 2, b: 3 } },
    { type: 'tool_call', tool: 'add', args: { a: 2, b: 3 } },
    { type: 'tool_call', tool: 'multiply', args: { a: 5, b: 4 } },
    { type: 'final', output: '20' },
  ]);
}

export async function runDemo() {
  const result = await runAgentLoop({
    model: buildDemoModel(),
    tools: buildDemoTools(),
    task: 'Compute (2 + 3) * 4',
  });

  for (const [index, { action, observation }] of result.history.entries()) {
    const label = action.type === 'tool_call' ? `${action.tool}(${JSON.stringify(action.args)})` : action.type;
    const outcome = observation.ok ? JSON.stringify(observation.result) : `error: ${observation.error}`;
    console.log(`round ${index + 1}: ${label} -> ${outcome}`);
  }
  console.log(`status: ${result.status}${result.output !== undefined ? `, output: ${result.output}` : ''}`);

  return result;
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  runDemo();
}
