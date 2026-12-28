import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import ReverbWidget from './ReverbWidget.svelte';

describe('ReverbWidget', () => {
  it('supports room presets, predelay/wet controls, and cleans up audio on unmount', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(ReverbWidget, {
      props: {
        title: 'Space Reverb',
        description: 'Dial room size, predelay, and decay.',
        audioService: rig.audioService,
      },
    });

    expect(rig.createContext).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole('button', { name: 'Hall' }));
    await fireEvent.input(screen.getByRole('slider', { name: /predelay/i }), {
      target: { value: '30' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /wet\/dry mix/i }), {
      target: { value: '30' },
    });

    expect(screen.getByRole('status', { name: /goal feedback/i })).toHaveTextContent(
      /target reached/i,
    );

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });

    unmount();
    expect(rig.convolvers).toHaveLength(1);
  });
});
