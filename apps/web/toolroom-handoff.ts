const toolroomOrigins = new Set([
  'https://neodym-toolroom.vercel.app',
  'http://127.0.0.1:43130',
  'http://localhost:43130',
]);

const requestState = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const installToken = /^[A-Za-z0-9_-]{32}$/;

export type ToolroomHandoff = {origin: string; state: string};

export function readToolroomHandoff(hash: string): ToolroomHandoff | undefined {
  const params = new URLSearchParams(hash.slice(1));
  const origin = params.get('toolroom');
  const state = params.get('state');
  if (params.size !== 2 || !origin || !toolroomOrigins.has(origin) || !state || !requestState.test(state)) return;
  return {origin, state};
}

export function sendToolroomApproval(handoff: ToolroomHandoff, token: unknown, opener: Pick<Window, 'closed' | 'postMessage'> | null) {
  if (!opener || opener.closed) throw new Error('Open TraceMini setup again from Toolroom.');
  if (typeof token !== 'string' || !installToken.test(token)) throw new Error('TraceMini could not prepare the connection. Try again.');
  opener.postMessage({type: 'toolroom:tracemini-approved', state: handoff.state, token}, handoff.origin);
}
