import { twd, userEvent, screenDom, expect } from 'twd-js';
import { describe, it, beforeEach, afterEach } from 'twd-js/runner';
import { queryClient } from '@/query-client';

// NOTE: the API layer (src/fake/fake-data.ts) is pure in-memory — it never
// calls fetch, so no twd.mockRequest is needed. Tests run against the real
// seeded fake data. checkAuth only accepts the exact token 'token-1234567890'.

describe('Authentication', () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
    twd.clearComponentMocks();
    localStorage.removeItem('token'); // default to logged-out
    queryClient.clear();
  });

  afterEach(() => {
    twd.clearRequestMockRules();
  });

  describe('login and register pages', () => {
    it('should render the login page with form fields and social logins', async () => {
      await twd.visit('/auth');

      const heading = await screenDom.findByRole(
        'heading',
        { name: 'Welcome back' },
        { timeout: 5000 }
      );
      twd.should(heading, 'be.visible');

      twd.should(screenDom.getByLabelText('Email'), 'be.visible');
      twd.should(screenDom.getByLabelText('Password'), 'be.visible');
      twd.should(screenDom.getByRole('button', { name: 'Login' }), 'be.visible');
      twd.should(
        screenDom.getByRole('button', { name: 'Login with Google' }),
        'be.visible'
      );
      twd.should(
        screenDom.getByRole('button', { name: 'Login with Apple' }),
        'be.visible'
      );
      twd.should(
        screenDom.getByRole('button', { name: 'Login with Meta' }),
        'be.visible'
      );
      twd.should(screenDom.getByRole('link', { name: 'Sign up' }), 'be.visible');
    });

    it('should navigate to the register page via the sign up link', async () => {
      await twd.visit('/auth');

      const signUpLink = await screenDom.findByRole(
        'link',
        { name: 'Sign up' },
        { timeout: 5000 }
      );
      await userEvent.click(signUpLink);

      const heading = await screenDom.findByRole(
        'heading',
        { name: 'Create an account' },
        { timeout: 3000 }
      );
      twd.should(heading, 'be.visible');
      await twd.url().should('contain.url', '/auth/register');

      twd.should(screenDom.getByLabelText('Full Name'), 'be.visible');
      twd.should(screenDom.getByLabelText('Email'), 'be.visible');
      twd.should(screenDom.getByLabelText('Password'), 'be.visible');
    });
  });

  describe('login flow', () => {
    it('should log in with Google and land in the chat page', async () => {
      await twd.visit('/auth');

      const googleButton = await screenDom.findByRole(
        'button',
        { name: 'Login with Google' },
        { timeout: 5000 }
      );
      await userEvent.click(googleButton);

      // loginUser (100ms) + checkAuth (150ms) + lazy ChatLayout (300ms on first load)
      const heading = await screenDom.findByRole(
        'heading',
        { name: 'No chat selected' },
        { timeout: 10000 }
      );
      twd.should(heading, 'be.visible');

      // Logged-in user is shown in the sidebar and the token is persisted
      await screenDom.findByText('Fernando Herrera', {}, { timeout: 3000 });
      expect(localStorage.getItem('token')).to.equal('token-1234567890');
      await twd.url().should('contain.url', '/chat');
    });
  });

});
