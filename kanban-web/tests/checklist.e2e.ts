import { describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';
import { pace } from './support/pace';

const ITEMS = ['Draft the notes', 'Review the notes', 'Fix the typos', 'Get approval', 'Publish the notes'];

describe('checklist', () => {
  test('shows 0/5 then 5/5 tasks on the card as the checklist is completed', { video: 'on' }, async ({ app, agent, screen }) => {
    await app.open('/');
    await pace();

    await agent.act('add a column named {name}', { params: { name: 'TODO' } });
    await screen.getByRole('heading', 'TODO').waitFor();
    await pace();

    await agent.act('add a card {text} to the TODO column', { params: { text: 'Write the release notes' } });
    await screen.getByRole('button', 'Open card Write the release notes').waitFor();
    await pace();

    await agent.act('open the card {text}', { params: { text: 'Write the release notes' } });
    await screen.getByRole('dialog', 'Card details').waitFor();
    await pace();

    for (const text of ITEMS) {
      await agent.act('add the checklist item {text}', { params: { text } });
      await screen.getByText(text).waitFor();
      await pace();
    }

    await agent.act('close the card details');
    await screen.getByRole('button', 'Open card Write the release notes').waitFor();
    await pace();

    await expect(screen.getByRole('button', 'Open card Write the release notes')).toContainText('0/5 tasks');
    await pace();

    await agent.act('open the card {text}', { params: { text: 'Write the release notes' } });
    await screen.getByRole('dialog', 'Card details').waitFor();
    await pace();

    for (const text of ITEMS) {
      await agent.act('mark the checklist item {text} as completed', { params: { text } });
      await pace();
    }

    await agent.act('close the card details');
    await screen.getByRole('button', 'Open card Write the release notes').waitFor();
    await pace();

    await expect(screen.getByRole('button', 'Open card Write the release notes')).toContainText('5/5 tasks');
    await pace();
  });
});
