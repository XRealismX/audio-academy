import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import ChorusWidget from './ChorusWidget.svelte';

describe('ChorusWidget', () => {
  it('renders stereo chorus controls and hits subtle widening target', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(ChorusWidget, {
      props: {
        title: 'Stereo Chorus',
        description: 'Widen a mono guitar subtly.',
        audioService: rig.audioService,
      },
    });

    expect(rig.createContext).not.toHaveBeenCalled();
    await fireEvent.input(screen.getByRole('slider', { name: /rate/i }), {
      target: { value: '1.0' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /depth/i }), {
      target: { value: '3.0' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /wet\/dry mix/i }), {
      target: { value: '40' },
    });

    expect(screen.getByRole('status', { name: /goal feedback/i })).toHaveTextContent(
      /target reached/i,
    );

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });

    unmount();
    expect(rig.delays).toHaveLength(2);
  });
});
