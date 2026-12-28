import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import GainStagingWidget from './GainStagingWidget.svelte';

describe('GainStagingWidget', () => {
  it('renders gain slider and accessible level meter without starting AudioContext on mount', () => {
    const rig = createFakeAudioRig();
    render(GainStagingWidget, {
      props: {
        title: 'Gain Staging Meter',
        description: 'Dial in gain while watching headroom.',
        audioService: rig.audioService,
      },
    });

    expect(screen.getByText('Gain Staging Meter')).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: /gain trim/i })).toHaveValue('6');
    expect(screen.getByText('-12.0 dBFS')).toBeInTheDocument();
    expect(screen.getByText('Healthy')).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: /signal level/i })).toBeInTheDocument();
    expect(rig.createContext).not.toHaveBeenCalled();
  });

  it('updates meter zone and live gain as gain trim moves from healthy to hot to ceiling', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(GainStagingWidget, {
      props: {
        title: 'Gain Staging Meter',
        description: 'Watch dBFS headroom.',
        audioService: rig.audioService,
      },
    });

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });

    const resetBtn = screen.getByRole('button', { name: /reset/i });
    expect(resetBtn).toBeDisabled();

    const slider = screen.getByRole('slider', { name: /gain trim/i });
    await fireEvent.input(slider, { target: { value: '15' } });
    expect(screen.getByText('-3.0 dBFS')).toBeInTheDocument();
    expect(screen.getByText('Hot')).toBeInTheDocument();
    expect(resetBtn).toBeEnabled();

    await fireEvent.dblClick(slider);
    expect(slider).toHaveValue('6');
    expect(resetBtn).toBeDisabled();

    await fireEvent.input(slider, { target: { value: '18' } });
    expect(screen.getByText('0.0 dBFS')).toBeInTheDocument();
    expect(screen.getByText('Clipping')).toBeInTheDocument();

    await fireEvent.click(resetBtn);
    expect(slider).toHaveValue('6');
    expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');

    unmount();
    expect(rig.oscillators[0].stop).toHaveBeenCalledTimes(1);
    expect(rig.waveShapers[0].disconnect).toHaveBeenCalledTimes(1);
  });
});
