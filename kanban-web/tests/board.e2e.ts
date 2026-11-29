import { describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { pace } from './support/pace';

describe('board', () => {
  test('adds a card to a new column', { video: 'on' }, async ({ app, agent, screen }) => {
    await app.open('/');
    await pace();

    await agent.act('add a column named {name}', { params: { name: 'To Do' } });
    await screen.getByRole('heading', 'To Do').waitFor();
    await pace();

    await agent.act('add a card {text} to the To Do column', { params: { text: 'Write the release notes' } });
    await pace();

    await expect(screen.getByRole('button', 'Open card Write the release notes')).toBeVisible();
    await expect(screen.getByRole('heading', 'To Do')).toBeVisible();
    await pace();
  });
});
