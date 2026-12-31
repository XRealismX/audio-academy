import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { AUDIO_CREDITS } from '../lib/audio/audioCredits';
import HelpReportMenu from './HelpReportMenu.svelte';

describe('HelpReportMenu', () => {
  it('opens a menu with all four issue forms, launches the selected URL, and closes', async () => {
    const onOpenUrl = vi.fn().mockResolvedValue(undefined);
    render(HelpReportMenu, { props: { version: '0.1.0', onOpenUrl } });

    const trigger = screen.getByRole('button', { name: /help \/ report/i });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu')).toBeInTheDocument();

    const bugItem = screen.getByRole('menuitem', { name: /bug report/i });
    expect(screen.getByRole('menuitem', { name: /performance issue/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /feature request/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /new learning content/i })).toBeInTheDocument();

    await fireEvent.click(bugItem);

    expect(onOpenUrl).toHaveBeenCalledOnce();
    const calledUrl = new URL(onOpenUrl.mock.calls[0][0]);
    expect(calledUrl.searchParams.get('template')).toBe('bug_report.yml');
    expect(calledUrl.searchParams.get('environment')).toContain('Audio Academy v0.1.0');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes on Escape and restores focus to the trigger button', async () => {
    render(HelpReportMenu, { props: { version: '0.1.0', onOpenUrl: vi.fn() } });
    const trigger = screen.getByRole('button', { name: /help \/ report/i });

    await fireEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /bug report/i })).toHaveFocus();

    await fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem', { name: /performance issue/i })).toHaveFocus();

    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes when clicking outside the menu container', async () => {
    render(HelpReportMenu, { props: { version: '0.1.0', onOpenUrl: vi.fn() } });
    const trigger = screen.getByRole('button', { name: /help \/ report/i });

    await fireEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    await fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens an accessible Audio Credits modal listing every credit entry and restores focus on close', async () => {
    const onOpenUrl = vi.fn().mockResolvedValue(undefined);
    render(HelpReportMenu, { props: { version: '0.1.0', onOpenUrl } });
    const trigger = screen.getByRole('button', { name: /help \/ report/i });

    await fireEvent.click(trigger);
    const creditsItem = screen.getByRole('menuitem', { name: /audio credits/i });
    await fireEvent.click(creditsItem);

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    const dialog = screen.getByRole('dialog', { name: /audio credits/i });
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    for (const entry of AUDIO_CREDITS) {
      expect(dialog).toHaveTextContent(entry.label);
      expect(dialog).toHaveTextContent(entry.license);
    }

    const escapedLabel = AUDIO_CREDITS[0].label.replace('+', '\\+');
    const source1Button = screen.getByRole('button', {
      name: new RegExp(`view source 1 for ${escapedLabel}`, 'i'),
    });
    const source2Button = screen.getByRole('button', {
      name: new RegExp(`view source 2 for ${escapedLabel}`, 'i'),
    });
    expect(source2Button).toBeInTheDocument();
    await fireEvent.click(source1Button);
    expect(onOpenUrl).toHaveBeenCalledWith(AUDIO_CREDITS[0].sourceUrls[0]);

    const licenseButton = screen.getByRole('button', {
      name: new RegExp(`view CC-BY 4\\.0 license deed for ${escapedLabel}`, 'i'),
    });
    await fireEvent.click(licenseButton);
    expect(onOpenUrl).toHaveBeenCalledWith(AUDIO_CREDITS[0].licenseUrl);

    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
