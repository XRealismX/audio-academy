import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import InlineAudioExample from './InlineAudioExample.svelte';

describe('InlineAudioExample', () => {
  it('stays lazy until Listen is clicked, toggles Before/After live, and disposes cleanly', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(InlineAudioExample, {
      props: {
        title: 'Pure Sine vs. Sawtooth',
        caption: 'Toggle to hear harmonics added at the same pitch.',
        preset: 'waveform-harmonics',
        beforeLabel: 'Sine',
        afterLabel: 'Sawtooth',
        audioService: rig.audioService,
      },
    });

    expect(rig.createContext).not.toHaveBeenCalled();
    const afterBtn = screen.getByRole('button', { name: /after: sawtooth/i });
    await fireEvent.click(afterBtn);
    expect(afterBtn).toHaveAttribute('aria-pressed', 'true');

    await fireEvent.click(screen.getByRole('button', { name: /listen/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });
    expect(rig.oscillators[0].type).toBe('sawtooth');

    unmount();
    expect(rig.oscillators[0].stop).toHaveBeenCalledTimes(1);
  });
});
