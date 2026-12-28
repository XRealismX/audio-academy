import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import LoudnessWidget from './LoudnessWidget.svelte';

describe('LoudnessWidget', () => {
  it('renders amplitude slider and canvas without starting AudioContext on mount', () => {
    const rig = createFakeAudioRig();
    render(LoudnessWidget, {
      props: {
        title: 'Amplitude & Loudness Control',
        description: 'Adjust wave height to hear perceived loudness change.',
        audioService: rig.audioService,
      },
    });

    expect(screen.getByText('Amplitude & Loudness Control')).toBeInTheDocument();
    const slider = screen.getByRole('slider', { name: /amplitude/i });
    expect(slider).toHaveAttribute('min', '0');
    expect(slider).toHaveAttribute('max', '100');
    expect(slider).toHaveValue('60');
    expect(screen.getByText(/60%/)).toBeInTheDocument();
    expect(screen.getByLabelText('Live waveform visualizer')).toBeInTheDocument();
    expect(rig.createContext).not.toHaveBeenCalled();
  });

  it('starts on user gesture, updates amplitude gain live, and disposes cleanly', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(LoudnessWidget, {
      props: {
        title: 'Amplitude & Loudness Control',
        description: 'Hear loudness change.',
        audioService: rig.audioService,
      },
    });

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });
    expect(rig.gains[0].gain.setValueAtTime).toHaveBeenCalledWith(0.6, rig.context.currentTime);

    const slider = screen.getByRole('slider', { name: /amplitude/i });
    await fireEvent.input(slider, { target: { value: '25' } });
    expect(screen.getByRole('status')).toHaveTextContent(/25%/);
    expect(rig.gains[0].gain.setValueAtTime).toHaveBeenLastCalledWith(
      0.25,
      rig.context.currentTime,
    );

    await fireEvent.input(slider, { target: { value: '0' } });
    expect(rig.gains[0].gain.setValueAtTime).toHaveBeenLastCalledWith(0, rig.context.currentTime);

    unmount();
    expect(rig.oscillators[0].stop).toHaveBeenCalledTimes(1);
    expect(rig.oscillators[0].disconnect).toHaveBeenCalledTimes(1);
  });
});
