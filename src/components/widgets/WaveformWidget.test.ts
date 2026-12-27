import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import WaveformWidget from './WaveformWidget.svelte';

describe('WaveformWidget', () => {
  it('renders waveform selector buttons and canvas without starting AudioContext on mount', () => {
    const rig = createFakeAudioRig();
    render(WaveformWidget, {
      props: {
        title: 'Waveform Switcher',
        description: 'Compare sine, triangle, square, and sawtooth waves.',
        audioService: rig.audioService,
      },
    });

    expect(screen.getByText('Waveform Switcher')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Sine/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /^Triangle/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: /^Square/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: /^Sawtooth/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByLabelText('Live waveform visualizer')).toBeInTheDocument();
    expect(rig.createContext).not.toHaveBeenCalled();
  });

  it('starts on user gesture, switches oscillator waveform live, and disposes cleanly', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(WaveformWidget, {
      props: {
        title: 'Waveform Switcher',
        description: 'Compare waveforms.',
        audioService: rig.audioService,
      },
    });

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });
    expect(rig.oscillators[0].type).toBe('sine');

    await fireEvent.click(screen.getByRole('button', { name: /^Square/i }));
    expect(screen.getByRole('button', { name: /^Square/i })).toHaveAttribute('aria-pressed', 'true');
    expect(rig.oscillators[0].type).toBe('square');

    await fireEvent.click(screen.getByRole('button', { name: /^Sawtooth/i }));
    expect(rig.oscillators[0].type).toBe('sawtooth');

    await fireEvent.click(screen.getByRole('button', { name: /^Triangle/i }));
    expect(rig.oscillators[0].type).toBe('triangle');

    unmount();
    expect(rig.oscillators[0].stop).toHaveBeenCalledTimes(1);
    expect(rig.oscillators[0].disconnect).toHaveBeenCalledTimes(1);
  });
});
