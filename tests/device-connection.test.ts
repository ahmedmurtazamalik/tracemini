import {describe, expect, it, vi} from 'vitest';
import {checkCliConnection, checkCliUpdate, deviceManagementAction} from '../apps/web/device-connection.js';

describe('manual CLI connection check', () => {
  it('checks only the workspace agents endpoint and returns the current user connection state', async () => {
    const requested: string[] = [];
    const result = await checkCliConnection(8, 8, async path => {
      requested.push(path);
      return [
        {id: 15, user_id: 8, machine_name: 'murtaza', status: 'online', revoked_at: null},
        {id: 20, user_id: 9, machine_name: 'other', status: 'online', revoked_at: null},
      ];
    });

    expect(requested).toEqual(['/workspaces/8/agents']);
    expect(result.state).toBe('connected');
    expect(result.machineNames).toEqual(['murtaza']);
    expect(result.agents).toHaveLength(2);
  });
});

describe('manual CLI update check', () => {
  it.each([['a', 'current'], ['b', 'different']])('compares the local build with the server build %s without credentials', async (serverBuild, result) => {
    const fetchBuilds = vi.fn()
      .mockResolvedValueOnce(Response.json({ok: true, buildId: 'a'.repeat(64)}))
      .mockResolvedValueOnce(Response.json({buildId: serverBuild.repeat(64)}));

    await expect(checkCliUpdate(fetchBuilds)).resolves.toBe(result);
    expect(fetchBuilds.mock.calls.map(([url, options]) => [url, options.credentials])).toEqual([
      ['http://127.0.0.1:43127/v1/status?includeBuild=1', 'omit'],
      ['/api/cli/build', 'omit'],
    ]);
  });

  it('distinguishes an older CLI from an unreachable local agent', async () => {
    const older = vi.fn().mockResolvedValueOnce(Response.json({ok: true, nonce: 'old-status-response'}));
    const unreachable = vi.fn().mockRejectedValueOnce(new TypeError('connection blocked'));

    await expect(checkCliUpdate(older)).resolves.toBe('unknown-build');
    await expect(checkCliUpdate(unreachable)).resolves.toBe('local-unavailable');
    expect(older).toHaveBeenCalledOnce();
    expect(unreachable).toHaveBeenCalledOnce();
  });
});

describe('device management actions', () => {
  it('offers website removal only after a device is revoked', () => {
    expect(deviceManagementAction({id: 7, status: 'online'}, 4)).toEqual({label: 'Revoke', method: 'POST', path: '/workspaces/4/agents/7/revoke'});
    expect(deviceManagementAction({id: 7, status: 'revoked'}, 4)).toEqual({label: 'Remove', method: 'DELETE', path: '/workspaces/4/agents/7'});
  });
});
