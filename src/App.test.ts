import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import packageJson from '../package.json';
import App from './App.svelte';

describe('App sidebar footer', () => {
  it('displays the formatted app version persistently across all views', async () => {
    render(App);
    const expectedLabel = `v${packageJson.version}`;

    expect(screen.getByText(expectedLabel)).toBeInTheDocument();

    for (const label of ['Library', 'Lesson', 'Profile', 'Home']) {
      await fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${label}\\b`, 'i') }));
      expect(screen.getByText(expectedLabel)).toBeInTheDocument();
    }
  });
});
