import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import FlangerWidget from './FlangerWidget.svelte';

describe('FlangerWidget', () => {
  it('tunes a musical drum-fill sweep without metallic ringing', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(FlangerWidget, {
      props: {
        title: 'Jet Flanger',
        description: 'Sweep comb-filtering across a drum fill.',
        audioService: rig.audioService,
      },
    });

    expect(rig.createContext).not.toHaveBeenCalled();
    await fireEvent.input(screen.getByRole('slider', { name: /rate/i }), {
      target: { value: '0.35' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /depth/i }), {
      target: { value: '3.5' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /feedback/i }), {
      target: { value: '45' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /wet\/dry mix/i }), {
      target: { value: '45' },
    });

    expect(screen.getByRole('status', { name: /goal feedback/i })).toHaveTextContent(
      /target reached/i,
    );

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });

    unmount();
    expect(rig.delays).toHaveLength(1);
  });
});
