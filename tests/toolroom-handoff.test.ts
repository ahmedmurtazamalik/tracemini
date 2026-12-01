import {describe, expect, it, vi} from 'vitest';
import {readToolroomHandoff, sendToolroomApproval} from '../apps/web/toolroom-handoff.js';

const state = '5301c7ac-7e61-4770-91ef-3026d94c3f72';
const token = 'A'.repeat(32);
const hash = (origin: string) => `#${new URLSearchParams({toolroom: origin, state})}`;

describe('Toolroom setup approval', () => {
  it('accepts exact Toolroom origins with a single request state', () => {
    for (const origin of ['https://neodym-toolroom.vercel.app', 'http://127.0.0.1:43130', 'http://localhost:43130']) {
      expect(readToolroomHandoff(hash(origin))).toEqual({origin, state});
    }
    expect(readToolroomHandoff(hash('https://neodym-toolroom.vercel.app.example.com'))).toBeUndefined();
    expect(readToolroomHandoff(hash('http://127.0.0.1:43131'))).toBeUndefined();
    expect(readToolroomHandoff(`${hash('http://127.0.0.1:43130')}&state=${state}`)).toBeUndefined();
    expect(readToolroomHandoff('#toolroom=https://neodym-toolroom.vercel.app&state=bad')).toBeUndefined();
  });

  it('sends only the setup grant and state to the exact opener origin', () => {
    const handoff = readToolroomHandoff(hash('https://neodym-toolroom.vercel.app'))!;
    const opener = {closed: false, postMessage: vi.fn()};
    expect(() => sendToolroomApproval(handoff, token, null)).toThrow('Open TraceMini setup again');
    expect(() => sendToolroomApproval(handoff, 'malformed', opener)).toThrow('could not prepare');
    expect(opener.postMessage).not.toHaveBeenCalled();
    sendToolroomApproval(handoff, token, opener);
    expect(opener.postMessage).toHaveBeenCalledExactlyOnceWith({type: 'toolroom:tracemini-approved', state, token}, handoff.origin);
  });
});
