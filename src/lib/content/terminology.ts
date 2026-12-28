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

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getSurfaceForms(entry: AudioTermDefinition): readonly string[] {
  return [entry.term, ...(entry.aliases ?? [])];
}

export function validateTerminology(
  terms: readonly AudioTermDefinition[],
  modules: readonly Module[],
): string[] {
  const errors: string[] = [];
  const validLessonIds = new Set(
    modules.flatMap((module) => module.lessons.map((lesson) => lesson.id)),
  );
  const seenIds = new Set<string>();
  const seenSurfaceForms = new Map<string, string>();

  for (const entry of terms) {
    const id = entry.id.trim();
    if (!id) {
      errors.push('AudioTermDefinition has empty id.');
    } else if (seenIds.has(id)) {
      errors.push(`AudioTermDefinition has duplicate id "${id}".`);
    } else {
      seenIds.add(id);
    }

    if (!entry.term.trim()) {
      errors.push(`Term "${id || '(unknown)'}" has empty term label.`);
    }

    if (!entry.definition.trim()) {
      errors.push(`Term "${id || '(unknown)'}" has empty definition.`);
    }

    if (!entry.lessonId.trim() || !validLessonIds.has(entry.lessonId)) {
      errors.push(
        `Term "${id || '(unknown)'}" references unknown lessonId "${entry.lessonId}".`,
      );
    }

    for (const surfaceForm of getSurfaceForms(entry)) {
      const trimmed = surfaceForm.trim();
      if (!trimmed) {
        errors.push(`Term "${id || '(unknown)'}" has empty alias.`);
        continue;
      }
      const key = trimmed.toLowerCase();
      const existingOwner = seenSurfaceForms.get(key);
      if (existingOwner) {
        errors.push(
          `Term "${id || '(unknown)'}" has duplicate term or alias "${trimmed}" (already used by "${existingOwner}").`,
        );
      } else {
        seenSurfaceForms.set(key, id || '(unknown)');
      }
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

  const surfaceToTerm = new Map<string, AudioTermDefinition>();
  const surfaceForms: string[] = [];

  for (const entry of terms) {
    for (const form of getSurfaceForms(entry)) {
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
    return [{ kind: 'text', text }];
  }

  surfaceForms.sort((a, b) => b.length - a.length);
  const pattern = new RegExp(
    `(?<![A-Za-z0-9_])(${surfaceForms.map(escapeRegExp).join('|')})(?![A-Za-z0-9_])`,
    'gi',
  );

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const match of text.matchAll(pattern)) {
    const matchIndex = match.index ?? 0;
    const matchedText = match[0];
    const term = surfaceToTerm.get(matchedText.toLowerCase());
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
