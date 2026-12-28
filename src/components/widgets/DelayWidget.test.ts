import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import DelayWidget from './DelayWidget.svelte';

describe('DelayWidget', () => {
  it('switches tempo divisions, toggles ping-pong, and reaches rhythmic target', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(DelayWidget, {
      props: {
        title: 'Stereo Echo Delay',
        description: 'Lock echoes to 120 BPM.',
        audioService: rig.audioService,
      },
    });

    expect(rig.createContext).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole('button', { name: '1/8 note' }));
    await fireEvent.input(screen.getByRole('slider', { name: /feedback/i }), {
      target: { value: '40' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /wet\/dry mix/i }), {
      target: { value: '35' },
    });

    expect(screen.getByRole('status', { name: /goal feedback/i })).toHaveTextContent(
      /target reached/i,
    );

    const pingPongBtn = screen.getByRole('button', { name: /ping-pong/i });
    await fireEvent.click(pingPongBtn);
    expect(pingPongBtn).toHaveAttribute('aria-pressed', 'true');

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });

    unmount();
    expect(rig.delays.length).toBeGreaterThanOrEqual(2);
  });
});
