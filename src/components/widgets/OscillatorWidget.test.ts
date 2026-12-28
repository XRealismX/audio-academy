import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import OscillatorWidget from './OscillatorWidget.svelte';

describe('OscillatorWidget', () => {
  it('renders controls and waveform canvas without starting AudioContext on mount', () => {
    const rig = createFakeAudioRig();
    render(OscillatorWidget, {
      props: {
        title: 'Oscillator & Waveform Visualizer',
        description: 'Sweep frequency in Hz to hear pitch change.',
        audioService: rig.audioService,
      },
    });

    expect(screen.getByText('Oscillator & Waveform Visualizer')).toBeInTheDocument();
    expect(
      screen.getByText(
        (_, node) =>
          node?.tagName === 'P' &&
          node.textContent?.replace(/\s+/g, ' ').trim() ===
            'Sweep frequency in Hz to hear pitch change.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /play/i })).toHaveAttribute('aria-pressed', 'false');

    const slider = screen.getByRole('slider', { name: /frequency/i });
    expect(slider).toHaveAttribute('min', '110');
    expect(slider).toHaveAttribute('max', '1760');
    expect(slider).toHaveValue('440');
    expect(screen.getByText('440 Hz')).toBeInTheDocument();
    expect(screen.getByLabelText('Live waveform visualizer')).toBeInTheDocument();
    expect(rig.createContext).not.toHaveBeenCalled();
  });

  it('starts on user gesture, updates pitch live from slider, and stops cleanly', async () => {
    const rig = createFakeAudioRig();
    render(OscillatorWidget, {
      props: {
        title: 'Oscillator & Waveform Visualizer',
        description: 'Sweep frequency in Hz.',
        audioService: rig.audioService,
      },
    });

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });

    expect(rig.createContext).toHaveBeenCalledTimes(1);
    expect(rig.oscillators[0].frequency.setValueAtTime).toHaveBeenCalledWith(
      440,
      rig.context.currentTime,
    );

    const slider = screen.getByRole('slider', { name: /frequency/i });
    await fireEvent.input(slider, { target: { value: '880' } });
    expect(screen.getByText('880 Hz')).toBeInTheDocument();
    expect(rig.oscillators[0].frequency.setValueAtTime).toHaveBeenLastCalledWith(
      880,
      rig.context.currentTime,
    );

    await fireEvent.click(screen.getByRole('button', { name: /stop/i }));
    expect(screen.getByRole('button', { name: /play/i })).toHaveAttribute('aria-pressed', 'false');
    expect(rig.oscillators[0].stop).toHaveBeenCalledTimes(1);
    expect(rig.oscillators[0].disconnect).toHaveBeenCalledTimes(1);
  });

  it('disposes audio resources when unmounted while playing', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(OscillatorWidget, {
      props: {
        title: 'Oscillator',
        description: 'Cleanup test.',
        audioService: rig.audioService,
      },
    });

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(rig.oscillators).toHaveLength(1);
    });

    unmount();
    expect(rig.oscillators[0].stop).toHaveBeenCalledTimes(1);
    expect(rig.oscillators[0].disconnect).toHaveBeenCalledTimes(1);
  });
});
