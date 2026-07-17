import { QueryClient } from '@tanstack/react-query';

// Module-level singleton so TWD tests can import and clear the cache in beforeEach.
export const queryClient = new QueryClient();
