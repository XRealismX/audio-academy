import { describe, expect, it, vi } from 'vitest';
import {
  buildIssueReportUrl,
  detectOsLabel,
  ISSUE_REPORT_OPTIONS,
  openExternalUrl,
} from './issueReport';

describe('issueReport', () => {
  it('maps all four report kinds to the repository YAML issue form filenames', () => {
    expect(ISSUE_REPORT_OPTIONS.map((option) => [option.kind, option.template])).toEqual([
      ['bug', 'bug_report.yml'],
      ['performance', 'performance.yml'],
      ['feature', 'feature_request.yml'],
      ['content', 'learning_content.yml'],
    ]);
  });

  it('builds URL-encoded GitHub issue URLs with pre-filled environment for bug and performance', () => {
    const bugUrl = new URL(
      buildIssueReportUrl('bug', { version: '0.1.0', os: 'Windows 11' }),
    );
    expect(`${bugUrl.origin}${bugUrl.pathname}`).toBe(
      'https://github.com/XRealismX/audio-academy/issues/new',
    );
    expect(bugUrl.searchParams.get('template')).toBe('bug_report.yml');
    expect(bugUrl.searchParams.get('environment')).toBe('Windows 11, Audio Academy v0.1.0');

    const perfUrl = new URL(
      buildIssueReportUrl('performance', { version: '0.2.3', os: 'macOS' }),
    );
    expect(perfUrl.searchParams.get('template')).toBe('performance.yml');
    expect(perfUrl.searchParams.get('environment')).toBe('macOS, Audio Academy v0.2.3');

    const featureUrl = new URL(
      buildIssueReportUrl('feature', { version: '0.1.0', os: 'Windows 11' }),
    );
    expect(featureUrl.searchParams.get('template')).toBe('feature_request.yml');
    expect(featureUrl.searchParams.has('environment')).toBe(false);

    const contentUrl = new URL(
      buildIssueReportUrl('content', { version: '0.1.0', os: 'Windows 11' }),
    );
    expect(contentUrl.searchParams.get('template')).toBe('learning_content.yml');
    expect(contentUrl.searchParams.has('environment')).toBe(false);
  });

  it('detects common desktop OS labels from user-agent strings', () => {
    expect(detectOsLabel('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('Windows');
    expect(detectOsLabel('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe('macOS');
    expect(detectOsLabel('Mozilla/5.0 (X11; Linux x86_64)')).toBe('Linux');
    expect(detectOsLabel('')).toBe('Unknown OS');
  });

  it('uses Tauri opener inside Tauri and window.open with safe attributes outside Tauri', async () => {
    const url = 'https://github.com/XRealismX/audio-academy/issues/new?template=bug_report.yml';
    const openUrl = vi.fn().mockResolvedValue(undefined);
    const windowOpen = vi.fn();

    await openExternalUrl(url, { isTauri: () => true, openUrl, windowOpen });
    expect(openUrl).toHaveBeenCalledWith(url);
    expect(windowOpen).not.toHaveBeenCalled();

    openUrl.mockClear();
    await openExternalUrl(url, { isTauri: () => false, openUrl, windowOpen });
    expect(openUrl).not.toHaveBeenCalled();
    expect(windowOpen).toHaveBeenCalledWith(url, '_blank', 'noopener,noreferrer');
  });
});
