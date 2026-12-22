jest.mock('@/lib/api/http', () => ({
  apiFetch: jest.fn(() => Promise.resolve({ data: undefined })),
}));

import { apiFetch } from '@/lib/api/http';
import { logQuestRep } from '@/lib/api/quests';

describe('quest actions', () => {
  beforeEach(() => jest.mocked(apiFetch).mockClear());

  it('send the requestId as Idempotency-Key', async () => {
    await logQuestRep('u1', 'q1', 'r1');
    expect(apiFetch).toHaveBeenCalledWith('/v1/me/quests/q1/log-rep', {
      method: 'POST',
      headers: { 'Idempotency-Key': 'r1' },
    });
  });

  it('send no key header without a requestId', async () => {
    await logQuestRep('u1', 'q1');
    expect(apiFetch).toHaveBeenCalledWith('/v1/me/quests/q1/log-rep', {
      method: 'POST',
      headers: undefined,
    });
  });
});
