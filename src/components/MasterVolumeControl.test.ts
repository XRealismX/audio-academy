import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import {
  createAudioSettingsStore,
  type AudioSettingsRecord,
  type AudioSettingsStorage,
} from '../lib/audio/settings.svelte';
import MasterVolumeControl from './MasterVolumeControl.svelte';

function createMemoryAudioStorage(): AudioSettingsStorage {
  let rawJson: string | null = null;
  return {
    async loadSettings() {
      return rawJson ? JSON.parse(rawJson) : null;
    },
    async saveSettings(settings: AudioSettingsRecord) {
      rawJson = JSON.stringify(settings);
    },
  };
}

describe('MasterVolumeControl', () => {
  it('displays volume slider, percentage readout, and mute toggle wired to the store', async () => {
    const store = createAudioSettingsStore(createMemoryAudioStorage());
    render(MasterVolumeControl, { props: { store } });

    const slider = screen.getByRole('slider', { name: /master volume/i });
    const muteBtn = screen.getByRole('button', { name: /^mute$/i });

    expect(slider).toHaveValue('100');
    expect(slider).toHaveAttribute('aria-valuetext', '100%');
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(muteBtn).toHaveAttribute('aria-pressed', 'false');

    await fireEvent.input(slider, { target: { value: '35' } });
    expect(store.volume).toBeCloseTo(0.35, 6);
    expect(slider).toHaveAttribute('aria-valuetext', '35%');
    expect(screen.getByText('35%')).toBeInTheDocument();

    await fireEvent.click(muteBtn);
    expect(store.muted).toBe(true);
    expect(muteBtn).toHaveAttribute('aria-pressed', 'true');
    expect(slider).toHaveAttribute('aria-valuetext', 'Muted');
    expect(screen.getByText('Muted')).toBeInTheDocument();

    await fireEvent.click(muteBtn);
    expect(store.muted).toBe(false);
    expect(slider).toHaveAttribute('aria-valuetext', '35%');
    expect(screen.getByText('35%')).toBeInTheDocument();

    const chimeToggle = screen.getByRole('button', { name: /celebration sounds/i });
    expect(chimeToggle).toHaveAttribute('aria-pressed', 'true');
    await fireEvent.click(chimeToggle);
    expect(store.celebrationSoundsEnabled).toBe(false);
    expect(chimeToggle).toHaveAttribute('aria-pressed', 'false');
  });
});
