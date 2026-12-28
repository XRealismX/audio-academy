import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import NoiseGateWidget from './NoiseGateWidget.svelte';

describe('NoiseGateWidget', () => {
  it('renders open/closed gate state graph and reaches clean silence target', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(NoiseGateWidget, {
      props: {
        title: 'Noise Gate',
        description: 'Mute amp hum between chords while keeping decays natural.',
        audioService: rig.audioService,
      },
    });

    expect(rig.createContext).not.toHaveBeenCalled();
    expect(screen.getByRole('img', { name: /noise gate state/i })).toBeInTheDocument();

    await fireEvent.input(screen.getByRole('slider', { name: /threshold/i }), {
      target: { value: '-26' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /release/i }), {
      target: { value: '140' },
    });
    await fireEvent.input(screen.getByRole('slider', { name: /range/i }), {
      target: { value: '-36' },
    });

    expect(screen.getByRole('status', { name: /goal feedback/i })).toHaveTextContent(
      /target reached/i,
    );

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });

    unmount();
    expect(rig.analysers.length).toBeGreaterThanOrEqual(2);
  });
});
