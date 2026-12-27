import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { dbToLinear } from '../../lib/audio/levels';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import DecibelsWidget from './DecibelsWidget.svelte';

describe('DecibelsWidget', () => {
  it('renders synced linear and decibel sliders without starting AudioContext on mount', () => {
    const rig = createFakeAudioRig();
    render(DecibelsWidget, {
      props: {
        title: 'Decibel Scale Explorer',
        description: 'Compare linear amplitude against decibels.',
        audioService: rig.audioService,
      },
    });

    expect(screen.getByText('Decibel Scale Explorer')).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: /linear amplitude/i })).toHaveValue('50');
    expect(screen.getByRole('slider', { name: /decibels/i })).toHaveValue('-6');
    expect(screen.getByLabelText('Live waveform visualizer')).toBeInTheDocument();
    expect(rig.createContext).not.toHaveBeenCalled();
  });

  it('syncs linear and decibel sliders, drives live gain, and disposes cleanly', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(DecibelsWidget, {
      props: {
        title: 'Decibel Scale Explorer',
        description: 'Compare linear and dB.',
        audioService: rig.audioService,
      },
    });

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });

    const dbSlider = screen.getByRole('slider', { name: /decibels/i });
    await fireEvent.input(dbSlider, { target: { value: '-6' } });
    expect(screen.getByText('-6.0 dB')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(rig.gains[0].gain.setValueAtTime).toHaveBeenLastCalledWith(
      dbToLinear(-6),
      rig.context.currentTime,
    );

    const linearSlider = screen.getByRole('slider', { name: /linear amplitude/i });
    await fireEvent.input(linearSlider, { target: { value: '10' } });
    expect(screen.getByText('-20.0 dB')).toBeInTheDocument();
    expect(rig.gains[0].gain.setValueAtTime).toHaveBeenLastCalledWith(
      0.1,
      rig.context.currentTime,
    );

    unmount();
    expect(rig.oscillators[0].stop).toHaveBeenCalledTimes(1);
    expect(rig.oscillators[0].disconnect).toHaveBeenCalledTimes(1);
  });
});
