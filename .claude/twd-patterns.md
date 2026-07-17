# TWD Project Patterns

## Project Configuration

- **Framework**: React 19
- **Vite base path**: `/`
- **Dev server port**: `5173`
- **Entry point**: `src/main.tsx`
- **Public folder**: `public/`

### Relay Commands

```bash
# Run all tests (default — base path is / and port is 5173)
npx twd-relay run
```

## Standard Imports

```typescript
import { twd, userEvent, screenDom, expect } from "twd-js";
import { describe, it, beforeEach, afterEach } from "twd-js/runner";
// Project-specific imports go here (added by user)
```

## Visit Paths

The Vite base path is `/`, so no prefix is needed:

```typescript
await twd.visit("/");
await twd.visit("/auth");
await twd.visit("/chat");
```

## Standard beforeEach / afterEach

```typescript
import { queryClient } from "@/query-client";

beforeEach(() => {
  twd.clearRequestMockRules();
  twd.clearComponentMocks();
  queryClient.clear();
  localStorage.removeItem("token"); // AUTH_SETUP — default to logged-out; seed a token for authed tests (see Auth Middleware)
});

afterEach(() => {
  twd.clearRequestMockRules();
});
```

## Server-State Cache

This project uses **TanStack Query v5**. Because `twd.visit(...)` is an SPA navigation (no page reload), the query cache survives between tests. Tests **must** clear it in `beforeEach`, otherwise queries return stale cached data and mocks never match — failures show up as "rule was not executed" even though the mock is registered correctly.

The cache is exposed as a module-level singleton at: `@/query-client` (`src/query-client.ts`). `src/App.tsx` imports this singleton and passes it to `<QueryClientProvider>`.

## API Service Types

Service/API functions and types are located in: `src/fake/fake-data.ts` (interfaces in `src/chat/interfaces/`).

**Important**: this API layer is pure in-memory — it never calls `fetch`. TWD's network request mocks (`twd.mockRequest` / `clearRequestMockRules`) have nothing to intercept for these calls. Tests run against the **real fake data** seeded in that module (project decision). Read `src/fake/fake-data.ts` to know the exact seeded clients/messages when writing assertions.

Available functions: `loginUser`, `checkAuth(token)`, `getClients`, `getClient(id)`, `getClientMessages(clientId)`, `getAllMessages`, `sendMessage(message)`.

## CSS / Component Library

- **Library**: Tailwind CSS 4 + Radix UI primitives (shadcn/ui-style wrappers in `src/components/ui/`)
- **Docs**: https://www.radix-ui.com/primitives/docs

When writing tests, refer to the Radix docs for correct ARIA roles and component structure (e.g. ScrollArea, Label).

## Auth Middleware

Route-based auth: `PrivateRoute` (`src/auth/components/PrivateRoute.tsx`) guards the `/chat` routes. Auth state comes from a TanStack Query with key `['user']` whose `queryFn` reads `localStorage.getItem('token')` and calls `checkAuth(token)` — no token means the query errors and the user is treated as logged out.

To test authenticated routes, seed the token **before** visiting:

```typescript
localStorage.setItem("token", "abc123"); // any truthy token accepted by checkAuth
await twd.visit("/chat");
```

For unauthenticated tests, rely on the standard `beforeEach` (it removes the token and clears the `['user']` query cache). Note: `checkAuth` runs at the router level, so the app shows a full-screen spinner while it resolves.

### Route → Permission Mapping

| Route | Required Permissions |
|-------|---------------------|
| `/auth`, `/auth/register` | none (public) |
| `/chat` | authenticated (`token` in localStorage) |
| `/chat/:clientId` | authenticated (`token` in localStorage) |
| `/`, `*` | redirects to `/auth` |

## Portals and Dialogs

Use `screenDomGlobal` instead of `screenDom` for elements rendered in portals (modals, dropdowns, tooltips):

```typescript
import { screenDomGlobal } from "twd-js";
const modal = screenDomGlobal.getByRole("dialog");
```
