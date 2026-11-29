import { describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { pace } from './support/pace';

describe('board', () => {
  test('adds a card to a new column', { video: 'on' }, async ({ app, screen }) => {
    await app.open('/');
    await pace();

    await screen.getByRole('textbox', 'New column name').fill('To Do');
    await pace();
    await screen.getByRole('button', 'Add column').tap();
    await screen.getByRole('heading', 'To Do').waitFor();
    await pace();

    await screen.getByRole('textbox', 'Card description').fill('Write the release notes');
    await pace();
    await screen.getByRole('button', 'Add card').tap();
    await pace();

    await expect(screen.getByRole('button', 'Open card Write the release notes')).toBeVisible();
    await expect(screen.getByRole('heading', 'To Do')).toBeVisible();
    await pace();
  });
});
