import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import SaturationWidget from './SaturationWidget.svelte';

describe('SaturationWidget', () => {
  it('switches saturation models and guides subtle warmth without harsh fuzz', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(SaturationWidget, {
      props: {
        title: 'Analog Saturator',
        description: 'Warm up a thin synth bass.',
        audioService: rig.audioService,
      },
    });

    expect(rig.createContext).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole('button', { name: 'Tube' }));
    await fireEvent.input(screen.getByRole('slider', { name: /drive/i }), {
      target: { value: '3.5' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /wet\/dry mix/i }), {
      target: { value: '50' },
    });

    expect(screen.getByRole('status', { name: /goal feedback/i })).toHaveTextContent(
      /target reached/i,
    );

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });

    unmount();
    expect(rig.waveShapers).toHaveLength(1);
  });
});
