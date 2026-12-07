import {LOCAL_AGENT_ENDPOINT} from './document-context.js';

export type CliDevice = {
  id: number;
  user_id: number;
  machine_name: string;
  status: 'online' | 'offline' | 'revoked';
  revoked_at: string | null;
};

export type CliConnectionState = 'connected' | 'offline' | 'not-detected';
export type CliUpdateState = 'current' | 'different' | 'unknown-build' | 'local-unavailable' | 'server-unavailable';

export function deviceManagementAction(device: Pick<CliDevice, 'id' | 'status'>, workspaceId: number) {
  return device.status === 'revoked'
    ? {label: 'Remove', method: 'DELETE', path: `/workspaces/${workspaceId}/agents/${device.id}`}
    : {label: 'Revoke', method: 'POST', path: `/workspaces/${workspaceId}/agents/${device.id}/revoke`};
}

export async function checkCliConnection(
  workspaceId: number,
  userId: number,
  loadAgents: (path: string) => Promise<CliDevice[]>,
) {
  const agents = await loadAgents(`/workspaces/${workspaceId}/agents`);
  const personalDevices = agents.filter(agent => agent.user_id === userId && !agent.revoked_at);
  const onlineDevices = personalDevices.filter(agent => agent.status === 'online');
  return {
    agents,
    state: onlineDevices.length ? 'connected' as const : personalDevices.length ? 'offline' as const : 'not-detected' as const,
    machineNames: (onlineDevices.length ? onlineDevices : personalDevices).map(agent => agent.machine_name),
  };
}

export async function checkCliUpdate(request: typeof fetch = fetch): Promise<CliUpdateState> {
  const readStatus = async (url: string, timeout: number) => {
    try {
      const response = await request(url, {
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(timeout),
      });
      if (response.ok) return await response.json();
    } catch {}
    return null;
  };
  const isBuildId = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
  const local = await readStatus(`${LOCAL_AGENT_ENDPOINT}/v1/status?includeBuild=1`, 20_000);
  if (local?.ok !== true) return 'local-unavailable';
  if (!isBuildId(local.buildId)) return 'unknown-build';

  const latest = await readStatus('/api/cli/build', 10_000);
  if (!isBuildId(latest?.buildId)) return 'server-unavailable';
  return local.buildId === latest.buildId ? 'current' : 'different';
}
