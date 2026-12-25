import { act, DEFAULT_MAX_STEPS, DEFAULT_MAX_RETRIES } from '../agentLoop.js';
import { toToolSpec } from '../tools.js';

export const PLAN_AND_EXECUTE_STRATEGY_NAME = 'Plan-and-Execute';

/**
 * Contestant 2: Plan-and-Execute.
 *
 * Unlike ReAct, this strategy commits to a whole sequence of tool calls
 * (a "plan") in one shot, then executes that sequence blindly. It only goes
 * back to the model if a step in the plan fails, at which point it asks for
 * a fresh plan with the failure visible in history. Once every planned step
 * has executed successfully, it asks the model one more time for the final
 * answer.
 *
 * The model is addressed through the same Provider.generate(context)
 * interface as ReAct — only the action type it returns differs ('plan'
 * instead of 'tool_call' per step) — so the same FakeModel/Provider classes
 * serve both strategies without modification.
 */
export async function runPlanAndExecuteStrategy({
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
  let stepsTaken = 0;

  while (stepsTaken < maxSteps) {
    const action = model.generate({ task, tools: toolSpecs, history });

    if (action.type === 'final') {
      return { status: 'done', output: action.output, history };
    }

    if (action.type !== 'plan') {
      throw new Error(`Unknown action type: ${action.type}`);
    }
    if (!Array.isArray(action.steps) || action.steps.length === 0) {
      throw new Error('Plan action must include a non-empty steps array');
    }

    for (const step of action.steps) {
      if (stepsTaken >= maxSteps) break;
      stepsTaken += 1;

      const observation = await act(toolMap, { tool: step.tool, args: step.args });
      history.push({ action: { type: 'tool_call', tool: step.tool, args: step.args }, observation });

      if (!observation.ok) {
        failureCount += 1;
        if (failureCount > maxRetries) {
          return { status: 'failed', reason: observation.error, history };
        }
        // Abandon the rest of this plan; the next generate() call, now able
        // to see the failure in history, is expected to return a new plan.
        break;
      }
    }
  }

  return { status: 'max_steps_exceeded', history };
}
