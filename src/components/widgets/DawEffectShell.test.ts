import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { createEffectController } from '../../lib/audio/effectRunner';
import { createFakeAudioRig } from '../../lib/audio/testAudioFake';
import DawEffectShell from './DawEffectShell.svelte';

describe('DawEffectShell', () => {
  it('renders Play/Stop, live Bypass (A/B) toggle, guided prompt feedback, and cleans up on unmount', async () => {
    const rig = createFakeAudioRig();
    const controller = createEffectController(rig.audioService, {
      initialParams: {},
      buildGraph(ctx) {
        const source = ctx.createBufferSource();
        source.buffer = ctx.createBuffer(1, 32, ctx.sampleRate);
        source.start();
        return {
          dryOutput: source,
          wetOutput: source,
          updateParams() {},
          stop() {
            source.stop();
            source.disconnect();
          },
        };
      },
    });

    const { unmount } = render(DawEffectShell, {
      props: {
        title: 'Test Effect Rack',
        description: 'Compare dry and wet audio.',
        controller,
        prompt: 'Dial the control into the target range.',
        feedback: 'Too gentle — adjust the control further.',
        feedbackStatus: 'adjust',
      },
    });

    expect(screen.getByText('Test Effect Rack')).toBeInTheDocument();
    expect(screen.getByText('Dial the control into the target range.')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: /goal feedback/i })).toHaveTextContent(
      'Too gentle — adjust the control further.',
    );

    const bypassBtn = screen.getByRole('button', { name: /bypass/i });
    expect(bypassBtn).toHaveAttribute('aria-pressed', 'false');
    await fireEvent.click(bypassBtn);
    expect(bypassBtn).toHaveAttribute('aria-pressed', 'true');
    expect(controller.isBypassed()).toBe(true);

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stop/i })).toHaveAttribute('aria-pressed', 'true');
    });

    unmount();
    expect(rig.bufferSources[0].stop).toHaveBeenCalledTimes(1);
  });

  it('switches displayed prompt and feedback in bonus goalMode and emits onBonusGoalChange', async () => {
    const rig = createFakeAudioRig();
    const controller = createEffectController(rig.audioService, {
      initialParams: {},
      buildGraph(ctx) {
        const source = ctx.createBufferSource();
        source.buffer = ctx.createBuffer(1, 32, ctx.sampleRate);
        source.start();
        return {
          dryOutput: source,
          wetOutput: source,
          updateParams() {},
          stop() {
            source.stop();
            source.disconnect();
          },
        };
      },
    });
    const onGoalChange = vi.fn();
    const onBonusGoalChange = vi.fn();

    const { rerender } = render(DawEffectShell, {
      props: {
        title: 'Bonus Shell Rack',
        description: 'Tests standard vs bonus goal display.',
        controller,
        prompt: 'Standard target.',
        feedback: 'Standard feedback.',
        feedbackStatus: 'adjust',
        bonusPrompt: 'Pro bonus target.',
        bonusFeedback: 'Bonus target reached.',
        bonusFeedbackStatus: 'achieved',
        goalMode: 'standard',
        onGoalChange,
        onBonusGoalChange,
      },
    });

    expect(screen.getByText('Goal:')).toBeInTheDocument();
    expect(screen.getByText('Standard target.')).toBeInTheDocument();
    expect(onGoalChange).toHaveBeenCalledWith({ status: 'adjust', message: 'Standard feedback.' });
    expect(onBonusGoalChange).toHaveBeenCalledWith({
      status: 'achieved',
      message: 'Bonus target reached.',
    });

    await rerender({ goalMode: 'bonus' });
    expect(screen.getByText('Bonus Goal:')).toBeInTheDocument();
    expect(screen.getByText('Pro bonus target.')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: /goal feedback/i })).toHaveTextContent(
      'Bonus target reached.',
    );
    expect(screen.queryByLabelText('Audio Source')).not.toBeInTheDocument();
  });

  it('renders Source Switcher and switches sources live during playback when controller supports it', async () => {
    const rig = createFakeAudioRig();
    const seenSources: string[] = [];
    const controller = createEffectController(rig.audioService, {
      initialParams: {},
      initialSourceKind: 'dry-vocal',
      async buildGraph(ctx, _params, sourceKind) {
        const label = sourceKind ?? 'dry-vocal';
        seenSources.push(label);
        const source = ctx.createBufferSource();
        source.buffer = ctx.createBuffer(1, 32, ctx.sampleRate);
        source.start();
        return {
          dryOutput: source,
          wetOutput: source,
          sourceOrigin: label === 'drum-fill' ? 'sample' : 'synthesized',
          updateParams() {},
          stop() {
            source.stop();
            source.disconnect();
          },
        };
      },
    });

    const { unmount } = render(DawEffectShell, {
      props: {
        title: 'Switchable Rack',
        description: 'Audition multiple sources.',
        controller,
        prompt: 'Adjust controls.',
        feedback: 'Ready.',
        feedbackStatus: 'adjust',
      },
    });

    const select = screen.getByLabelText('Audio Source');
    expect(select).toHaveValue('dry-vocal');

    await fireEvent.click(screen.getByRole('button', { name: /play/i }));
    await waitFor(() => {
      expect(screen.getByText('Synthesized')).toBeInTheDocument();
    });

    await fireEvent.change(select, { target: { value: 'drum-fill' } });
    await waitFor(() => {
      expect(select).toHaveValue('drum-fill');
      expect(screen.getByText('Audio Sample')).toBeInTheDocument();
    });
    expect(seenSources).toEqual(['dry-vocal', 'drum-fill']);

    unmount();
  });
});
