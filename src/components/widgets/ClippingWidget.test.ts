import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import ClippingWidget from './ClippingWidget.svelte';

describe('ClippingWidget', () => {
  it('renders Clean/Clipped toggles and drive slider without starting AudioContext on mount', () => {
    const rig = createFakeAudioRig();
    render(ClippingWidget, {
      props: {
        title: 'Clean vs. Clipped Signal',
        description: 'Push drive above 0 dB to hear and see hard clipping.',
        audioService: rig.audioService,
      },
    });

    expect(screen.getByText('Clean vs. Clipped Signal')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Clean/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /^Clipped/i })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('slider', { name: /drive/i })).toHaveValue('-6');
    expect(screen.getByText('Headroom intact')).toBeInTheDocument();
    expect(rig.createContext).not.toHaveBeenCalled();
  });

  it('switches between clean headroom and overdriven hard clipping live', async () => {
    const rig = createFakeAudioRig();
    const { unmount } = render(ClippingWidget, {
      props: {
        title: 'Clean vs. Clipped Signal',
        description: 'Compare clean and clipped signals.',
        audioService: rig.audioService,
      },
    });

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });
    expect(rig.waveShapers).toHaveLength(1);

    await fireEvent.click(screen.getByRole('button', { name: /^Clipped/i }));
    expect(screen.getByRole('button', { name: /^Clipped/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('+9.0 dB')).toBeInTheDocument();
    expect(screen.getByText('Clipping')).toBeInTheDocument();
    const lastDrivenGain =
      rig.gains[0].gain.setValueAtTime.mock.calls.at(-1)?.[0] ?? 0;
    expect(lastDrivenGain).toBeGreaterThan(2);

    await fireEvent.click(screen.getByRole('button', { name: /^Clean/i }));
    expect(screen.getByText('-6.0 dB')).toBeInTheDocument();
    expect(screen.getByText('Headroom intact')).toBeInTheDocument();

    unmount();
    expect(rig.oscillators[0].stop).toHaveBeenCalledTimes(1);
    expect(rig.waveShapers[0].disconnect).toHaveBeenCalledTimes(1);
  });
});
