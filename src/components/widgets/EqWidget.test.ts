import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import EqWidget from './EqWidget.svelte';

describe('EqWidget', () => {
  it('renders 4-band controls and updates guided feedback without starting audio on mount', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(EqWidget, {
      props: {
        title: '4-Band Parametric EQ',
        description: 'Cut mud and add clarity.',
        audioService: rig.audioService,
      },
    });

    expect(rig.createContext).not.toHaveBeenCalled();
    expect(screen.getByRole('img', { name: /eq frequency response/i })).toBeInTheDocument();

    const lowMidGain = screen.getByRole('slider', { name: /low-mid gain/i });
    const midGain = screen.getByRole('slider', { name: /high-mid gain/i });
    await fireEvent.input(lowMidGain, { target: { value: '-5' } });
    await fireEvent.input(midGain, { target: { value: '3' } });

    expect(screen.getByRole('status', { name: /goal feedback/i })).toHaveTextContent(
      /target reached/i,
    );

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });

    unmount();
    expect(rig.biquadFilters).toHaveLength(4);
  });
});
