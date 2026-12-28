import type { Module } from './schema';

export interface AudioTermDefinition {
  readonly id: string;
  readonly term: string;
  readonly aliases?: readonly string[];
  readonly definition: string;
  readonly lessonId: string;
}

export type TextSegment =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'term'; readonly text: string; readonly term: AudioTermDefinition };

interface CompiledMatcher {
  readonly regex: RegExp;
  readonly surfaceToTerm: Map<string, AudioTermDefinition>;
}

const matcherCache = new WeakMap<readonly AudioTermDefinition[], CompiledMatcher | null>();

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getCompiledMatcher(terms: readonly AudioTermDefinition[]): CompiledMatcher | null {
  if (matcherCache.has(terms)) {
    return matcherCache.get(terms) ?? null;
  }

  const surfaceToTerm = new Map<string, AudioTermDefinition>();
  const surfaceForms: string[] = [];

  for (const entry of terms) {
    const candidates = [entry.term, ...(entry.aliases ?? [])];
    for (const form of candidates) {
      const trimmed = form.trim();
      if (!trimmed) {
        continue;
      }
      const key = trimmed.toLowerCase();
      if (!surfaceToTerm.has(key)) {
        surfaceToTerm.set(key, entry);
        surfaceForms.push(trimmed);
      }
    }
  }

  if (surfaceForms.length === 0) {
    matcherCache.set(terms, null);
    return null;
  }

  surfaceForms.sort((a, b) => b.length - a.length);
  const compiled: CompiledMatcher = {
    regex: new RegExp(
      `(?<![A-Za-z0-9_])(${surfaceForms.map(escapeRegExp).join('|')})(?![A-Za-z0-9_])`,
      'gi',
    ),
    surfaceToTerm,
  };
  matcherCache.set(terms, compiled);
  return compiled;
}

export function validateTerminology(
  terms: readonly AudioTermDefinition[],
  modules: readonly Module[],
): readonly string[] {
  const errors: string[] = [];
  const validLessonIds = new Set(
    modules.flatMap((module) => module.lessons.map((lesson) => lesson.id)),
  );
  const seenIds = new Set<string>();
  const seenSurfaceForms = new Map<string, string>();

  function recordSurfaceForm(ownerLabel: string, rawValue: string, kind: 'term' | 'alias'): void {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      errors.push(
        kind === 'term'
          ? `Term "${ownerLabel}" has empty term label.`
          : `Term "${ownerLabel}" has empty alias.`,
      );
      return;
    }
    const key = trimmed.toLowerCase();
    const existingOwner = seenSurfaceForms.get(key);
    if (existingOwner) {
      errors.push(
        `Term "${ownerLabel}" has duplicate term or alias "${trimmed}" (already used by "${existingOwner}").`,
      );
    } else {
      seenSurfaceForms.set(key, ownerLabel);
    }
  }

  for (const entry of terms) {
    const id = entry.id.trim();
    const ownerLabel = id || '(unknown)';
    if (!id) {
      errors.push('AudioTermDefinition has empty id.');
    } else if (seenIds.has(id)) {
      errors.push(`AudioTermDefinition has duplicate id "${id}".`);
    } else {
      seenIds.add(id);
    }

    if (!entry.definition.trim()) {
      errors.push(`Term "${ownerLabel}" has empty definition.`);
    }

    if (!entry.lessonId.trim() || !validLessonIds.has(entry.lessonId)) {
      errors.push(`Term "${ownerLabel}" references unknown lessonId "${entry.lessonId}".`);
    }

    recordSurfaceForm(ownerLabel, entry.term, 'term');
    for (const alias of entry.aliases ?? []) {
      recordSurfaceForm(ownerLabel, alias, 'alias');
    }
  }

  return errors;
}

export function tokenizeTerminology(
  text: string,
  terms: readonly AudioTermDefinition[],
): TextSegment[] {
  if (!text) {
    return [];
  }

  const matcher = getCompiledMatcher(terms);
  if (!matcher) {
    return [{ kind: 'text', text }];
  }

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const match of text.matchAll(matcher.regex)) {
    const matchIndex = match.index ?? 0;
    const matchedText = match[0];
    const term = matcher.surfaceToTerm.get(matchedText.toLowerCase());
    if (!term) {
      continue;
    }

    if (matchIndex > cursor) {
      segments.push({ kind: 'text', text: text.slice(cursor, matchIndex) });
    }
    segments.push({ kind: 'term', text: matchedText, term });
    cursor = matchIndex + matchedText.length;
  }

  if (cursor < text.length) {
    segments.push({ kind: 'text', text: text.slice(cursor) });
  }

  return segments.length > 0 ? segments : [{ kind: 'text', text }];
}
