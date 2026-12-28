import { isTauri as tauriIsTauri } from '@tauri-apps/api/core';
import { openUrl as tauriOpenUrl } from '@tauri-apps/plugin-opener';
import { formatAppVersion } from './appVersion';

export const REPO_ISSUES_NEW_URL = 'https://github.com/XRealismX/audio-academy/issues/new';

export type IssueReportKind = 'bug' | 'performance' | 'feature' | 'content';

export interface IssueReportOption {
  readonly kind: IssueReportKind;
  readonly label: string;
  readonly template: string;
  readonly prefillEnvironment: boolean;
}

export const ISSUE_REPORT_OPTIONS: readonly IssueReportOption[] = [
  {
    kind: 'bug',
    label: 'Bug report',
    template: 'bug_report.yml',
    prefillEnvironment: true,
  },
  {
    kind: 'performance',
    label: 'Performance issue',
    template: 'performance.yml',
    prefillEnvironment: true,
  },
  {
    kind: 'feature',
    label: 'Feature request',
    template: 'feature_request.yml',
    prefillEnvironment: false,
  },
  {
    kind: 'content',
    label: 'New learning content',
    template: 'learning_content.yml',
    prefillEnvironment: false,
  },
];

export interface IssueReportContext {
  readonly version: string;
  readonly os?: string;
}

export function detectOsLabel(
  userAgent: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
): string {
  const normalized = userAgent.toLowerCase();
  if (normalized.includes('win')) {
    return 'Windows';
  }
  if (normalized.includes('mac')) {
    return 'macOS';
  }
  if (normalized.includes('linux')) {
    return 'Linux';
  }
  return 'Unknown OS';
}

export function buildIssueReportUrl(
  kind: IssueReportKind,
  context: IssueReportContext,
): string {
  const option = ISSUE_REPORT_OPTIONS.find((candidate) => candidate.kind === kind);
  if (!option) {
    throw new Error(`Unknown issue report kind: "${kind}"`);
  }

  const url = new URL(REPO_ISSUES_NEW_URL);
  url.searchParams.set('template', option.template);

  if (option.prefillEnvironment) {
    const os = context.os?.trim() || detectOsLabel();
    const version = formatAppVersion(context.version);
    url.searchParams.set('environment', `${os}, Audio Academy ${version}`);
  }

  return url.toString();
}

export interface OpenExternalUrlDeps {
  readonly isTauri?: () => boolean;
  readonly openUrl?: (url: string) => Promise<void>;
  readonly windowOpen?: (url: string, target: string, features: string) => unknown;
}

export async function openExternalUrl(
  url: string,
  deps: OpenExternalUrlDeps = {},
): Promise<void> {
  const checkIsTauri = deps.isTauri ?? tauriIsTauri;
  if (checkIsTauri()) {
    const opener = deps.openUrl ?? ((target: string) => tauriOpenUrl(target));
    await opener(url);
    return;
  }

  const openWindow =
    deps.windowOpen ??
    ((target: string, name: string, features: string) => window.open(target, name, features));
  openWindow(url, '_blank', 'noopener,noreferrer');
}
