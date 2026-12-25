import { toToolSpec } from './tools.js';

export const DEFAULT_MAX_STEPS = 10;
export const DEFAULT_MAX_RETRIES = 2;

/**
 * Minimal plan/act/observe/retry loop:
 *   plan    - ask the provider what to do next, given task + history so far
 *   act     - run the chosen tool (or stop, if the provider returned 'final')
 *   observe - record the tool's result (or error) into history
 *   retry   - on a failed tool call, loop back to plan with the failure
 *             visible in history, up to maxRetries failures total
 *
 * The provider is only ever addressed through its generate(context)
 * interface, so this function works identically against a deterministic
 * fake model (for tests) or a real model (later milestones).
 */
export async function runAgentLoop({
  model,
  tools,
  task,
  maxSteps = DEFAULT_MAX_STEPS,
  maxRetries = DEFAULT_MAX_RETRIES,
}) {
  const toolMap = new Map(tools.map((tool) => [tool.name, tool]));
  const toolSpecs = tools.map(toToolSpec);
  const history = [];
  let failureCount = 0;

  for (let step = 0; step < maxSteps; step += 1) {
    const action = model.generate({ task, tools: toolSpecs, history });

    if (action.type === 'final') {
      return { status: 'done', output: action.output, history };
    }

    if (action.type !== 'tool_call') {
      throw new Error(`Unknown action type: ${action.type}`);
    }

    const observation = await act(toolMap, action);
    history.push({ action, observation });

    if (!observation.ok) {
      failureCount += 1;
      if (failureCount > maxRetries) {
        return { status: 'failed', reason: observation.error, history };
      }
    }
  }

  return { status: 'max_steps_exceeded', history };
}

export async function act(toolMap, action) {
  const tool = toolMap.get(action.tool);
  if (!tool) {
    return { ok: false, error: `Unknown tool: ${action.tool}` };
  }
  try {
    const result = await tool.run(action.args);
    return { ok: true, result };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}
