import { twd, userEvent, screenDom, expect } from 'twd-js';
import { describe, it, beforeEach, afterEach } from 'twd-js/runner';
import { queryClient } from '@/query-client';

// NOTE: the API layer (src/fake/fake-data.ts) is pure in-memory — it never
// calls fetch, so no twd.mockRequest is needed. Assertions run against the
// real seeded clients/messages in that module.
//
// Seeded data used here:
// - C1-74999 Juan Rodríguez (BASIC) — has 3 seeded messages
// - C1-68195 Ana Campos (PRO) — has NO messages (kept message-free: no test
//   may send a message to this client, or the empty-state test breaks)

const VALID_TOKEN = 'token-1234567890'; // the only token checkAuth accepts

describe('Chat (authenticated)', () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
    twd.clearComponentMocks();
    // Seed the token BEFORE clearing the cache so the ['user'] refetch
    // triggered by queryClient.clear() sees an authenticated session.
    localStorage.setItem('token', VALID_TOKEN);
    queryClient.clear();
  });

  afterEach(() => {
    twd.clearRequestMockRules();
  });

  describe('layout and contacts', () => {
    it('should show the contact list and the no-chat-selected state', async () => {
      await twd.visit('/chat');

      // checkAuth (150ms) + lazy ChatLayout (300ms on first load)
      const heading = await screenDom.findByRole(
        'heading',
        { name: 'No chat selected' },
        { timeout: 8000 }
      );
      twd.should(heading, 'be.visible');

      // Sidebar shows the logged-in user and the seeded contacts
      await screenDom.findByText('Fernando Herrera', {}, { timeout: 3000 });
      await screenDom.findByText('Juan Rodríguez', {}, { timeout: 3000 });
      twd.should(screenDom.getByText('María Vargas'), 'be.visible');
      twd.should(screenDom.getByText('Ana Campos'), 'be.visible');
      twd.should(screenDom.getByText('Sofía Blanco'), 'be.visible');

      // Contact details panel shows the no-contact-selected message
      twd.should(
        screenDom.getByText(
          'Por favor, seleccione un cliente para iniciar una conversación'
        ),
        'be.visible'
      );
    });

    it('should log out and return to the login page', async () => {
      await twd.visit('/chat');

      const logoutButton = await screenDom.findByRole(
        'button',
        { name: 'Logout' },
        { timeout: 8000 }
      );
      await userEvent.click(logoutButton);

      await screenDom.findByRole(
        'heading',
        { name: 'Welcome back' },
        { timeout: 5000 }
      );
      await twd.url().should('contain.url', '/auth');
      expect(localStorage.getItem('token')).to.equal(null);
    });
  });

  describe('conversation', () => {
    it('should open a client conversation showing messages and contact details', async () => {
      await twd.visit('/chat');

      const contactLink = await screenDom.findByRole(
        'link',
        { name: /Juan Rodríguez/ },
        { timeout: 8000 }
      );
      await userEvent.click(contactLink);
      await twd.url().should('contain.url', '/chat/C1-74999');

      // Seeded conversation messages are rendered
      await screenDom.findByText(
        'Hola, necesito información sobre cómo actualizar mi plan actual.',
        {},
        { timeout: 3000 }
      );
      twd.should(
        screenDom.getByText(
          'Sí, me gustaría conocer los beneficios del plan Pro.'
        ),
        'be.visible'
      );

      // Contact details panel shows the selected client's info
      await screenDom.findByRole(
        'heading',
        { name: 'Juan Rodríguez' },
        { timeout: 3000 }
      );
      twd.should(screenDom.getByText('jrodriguez@gmail.com'), 'be.visible');
      twd.should(screenDom.getByText('C1-74999'), 'be.visible');
      // Plan appears twice: under the avatar and in the Account Details row
      expect(screenDom.getAllByText('BASIC')).to.have.length(2);
    });

    it('should send a message and display it in the conversation', async () => {
      await twd.visit('/chat/C1-74999');

      const textarea = await screenDom.findByPlaceholderText(
        'Type a message as a customer',
        {},
        { timeout: 8000 }
      );

      // Unique content: the in-memory store persists between runs in the
      // same browser tab, so a fixed string would match multiple elements.
      const content = `Automated TWD reply ${Date.now()}`;
      await userEvent.type(textarea, content);
      await userEvent.click(screenDom.getByRole('button', { name: 'Send' }));

      await screenDom.findByText(content, {}, { timeout: 3000 });
      twd.should(textarea, 'have.value', '');
    });

    it('should show the empty state for a client without messages', async () => {
      await twd.visit('/chat/C1-68195');

      await screenDom.findByText('No hay mensajes', {}, { timeout: 8000 });

      // Contact details still load for the selected client
      await screenDom.findByRole(
        'heading',
        { name: 'Ana Campos' },
        { timeout: 3000 }
      );
      twd.should(screenDom.getByText('alcampos@hotmail.com'), 'be.visible');
      expect(screenDom.getAllByText('PRO')).to.have.length(2);
    });
  });
});
