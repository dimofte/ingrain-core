import { expect, test, type Page } from '@playwright/test';

// The local mail catcher is Mailpit, NOT Inbucket — the `[inbucket]` key in config.toml is
// legacy naming. API: GET /api/v1/messages (list), GET /api/v1/message/{ID} (detail).
const MAILPIT_URL = 'http://127.0.0.1:54324';

interface MailpitMessage {
  ID: string;
  To: { Address: string }[];
}

/** Local-only: the round-trip tests need Mailpit, which does not exist against remote Supabase. */
const hasMailpit = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${MAILPIT_URL}/api/v1/messages`);
    return response.ok;
  } catch {
    return false;
  }
};

const uniqueEmail = (prefix: string) => `${prefix}-${Date.now()}@e2e.test`;

/** Poll Mailpit for the newest message to `email` and pull the 6-digit code out of it. */
const readCode = async (email: string): Promise<string> => {
  for (let attempt = 0; attempt < 20; attempt++) {
    const listResponse = await fetch(`${MAILPIT_URL}/api/v1/messages`);
    if (listResponse.ok) {
      const { messages } = (await listResponse.json()) as { messages: MailpitMessage[] };
      // Mailpit returns newest first; match on recipient so parallel specs don't cross-talk.
      const match = messages.find((m) =>
        m.To.some((to) => to.Address.toLowerCase() === email.toLowerCase())
      );
      if (match) {
        const detail = (await (
          await fetch(`${MAILPIT_URL}/api/v1/message/${match.ID}`)
        ).json()) as { HTML?: string; Text?: string };
        const body = `${detail.HTML ?? ''}${detail.Text ?? ''}`;
        const code = body.match(/\b\d{6}\b/);
        if (code) return code[0];
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`No OTP code arrived for ${email}`);
};

const submitEmail = async (page: Page, email: string) => {
  await page.getByTestId('email-input').fill(email);
  await page.getByTestId('send-code-button').click();
};

test.describe('Email OTP - login screen', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('requires an email address', async ({ page }) => {
    await page.getByTestId('send-code-button').click();
    await expect(page.getByTestId('feedback-error')).toHaveText('Enter your email address.');
  });

  test('rejects a malformed email address', async ({ page }) => {
    await submitEmail(page, 'not-an-email');
    await expect(page.getByTestId('feedback-error')).toHaveText('Enter a valid email address.');
  });

  test('reports a missing account without duplicating the register prompt', async ({ page }) => {
    await submitEmail(page, uniqueEmail('nobody'));
    await expect(page.getByTestId('feedback-error')).toHaveText('No account with that email.');
    // The standing "New here? Create an account" prompt is the only route to register —
    // the error must not add a second one right above it.
    await expect(page.getByTestId('register-link')).toBeVisible();
    await expect(page.getByText('Create an account')).toHaveCount(1);
  });

  test('navigates to the register screen and carries the typed email', async ({ page }) => {
    const email = uniqueEmail('carry');
    await page.getByTestId('email-input').fill(email);
    await page.getByTestId('register-link').click();

    // router.push keeps the login screen mounted in the stack, so scope to the register
    // container — an unscoped email-input matches both screens.
    const register = page.getByTestId('register-container');
    await expect(register).toBeVisible();
    await expect(register.getByTestId('email-input')).toHaveValue(email);
  });
});

test.describe('Email OTP - register screen', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/(auth)/register');
    await page.waitForLoadState('networkidle');
  });

  test('requires an email address', async ({ page }) => {
    await page.getByTestId('send-code-button').click();
    await expect(page.getByTestId('feedback-error')).toHaveText('Enter your email address.');
  });

  test('requires a name', async ({ page }) => {
    await page.getByTestId('email-input').fill(uniqueEmail('noname'));
    await page.getByTestId('send-code-button').click();
    await expect(page.getByTestId('feedback-error')).toHaveText('Enter your name.');
  });
});

test.describe('Email OTP - full round trip', () => {
  // test.skip() only accepts a SYNCHRONOUS condition, so probe once in beforeAll and gate on
  // the result. Passing an async callback would hand it a Promise, which is always truthy —
  // silently skipping every test in this block.
  let mailpitAvailable = false;

  test.beforeAll(async () => {
    mailpitAvailable = await hasMailpit();
  });

  test.beforeEach(() => {
    test.skip(!mailpitAvailable, 'Mailpit not reachable (remote Supabase)');
  });

  test('registers, verifies the emailed code, and lands on the dashboard', async ({ page }) => {
    const email = uniqueEmail('signup');

    await page.goto('/(auth)/register');
    await page.waitForLoadState('networkidle');

    await page.getByTestId('email-input').fill(email);
    await page.getByTestId('name-input').fill('E2E Tester');
    await page.getByTestId('send-code-button').click();

    await expect(page.getByTestId('verify-container')).toBeVisible({ timeout: 15000 });

    const code = await readCode(email);
    await page.getByTestId('code-input').fill(code);
    await page.getByTestId('verify-button').click();

    await expect(page.getByTestId('auth-container')).toHaveCount(0, { timeout: 15000 });
    await expect(page.getByTestId('verify-container')).toHaveCount(0);
  });

  test('rejects a wrong code', async ({ page }) => {
    const email = uniqueEmail('badcode');

    await page.goto('/(auth)/register');
    await page.waitForLoadState('networkidle');
    await page.getByTestId('email-input').fill(email);
    await page.getByTestId('name-input').fill('E2E Tester');
    await page.getByTestId('send-code-button').click();

    await expect(page.getByTestId('verify-container')).toBeVisible({ timeout: 15000 });

    await page.getByTestId('code-input').fill('000000');
    await page.getByTestId('verify-button').click();

    await expect(page.getByTestId('feedback-error')).toHaveText(
      'That code is wrong or has expired. Request a new one.'
    );
  });

  test('disables resend behind a countdown', async ({ page }) => {
    const email = uniqueEmail('cooldown');

    await page.goto('/(auth)/register');
    await page.waitForLoadState('networkidle');
    await page.getByTestId('email-input').fill(email);
    await page.getByTestId('name-input').fill('E2E Tester');
    await page.getByTestId('send-code-button').click();

    await expect(page.getByTestId('verify-container')).toBeVisible({ timeout: 15000 });

    const resend = page.getByTestId('resend-button');
    await expect(resend).toBeDisabled();
    await expect(resend).toContainText(/Resend in \d+s/);
  });
});
