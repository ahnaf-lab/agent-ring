/**
 * A tool is anything the agent loop can invoke during the "act" phase.
 * run() may be async; it should throw to signal failure rather than return
 * an error value, so the loop can treat all failures the same way.
 */
export function createTool(name, description, run) {
  if (typeof name !== 'string' || name.length === 0) {
    throw new Error('Tool name must be a non-empty string');
  }
  if (typeof run !== 'function') {
    throw new Error(`Tool "${name}" must provide a run function`);
  }
  return { name, description, run };
}

export function toToolSpec({ name, description }) {
  return { name, description };
}
