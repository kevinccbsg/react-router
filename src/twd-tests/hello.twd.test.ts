import { twd } from 'twd-js';
import { describe, it, beforeEach, afterEach } from 'twd-js/runner';
import { queryClient } from '@/query-client';

describe('App Smoke Test', () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
    twd.clearComponentMocks();
    queryClient.clear();
    localStorage.removeItem('token');
  });

  afterEach(() => {
    twd.clearRequestMockRules();
  });

  it('renders the login page', async () => {
    // Use the /twd skill to write actual test content
  });
});
