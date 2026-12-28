import type { KnowledgeCheck, Lesson } from './schema';

export interface CheckAttemptResult {
  readonly checkId: string;
  readonly selectedOptionId: string;
  readonly isCorrect: boolean;
  readonly feedback: string;
}

export function evaluateKnowledgeCheck(
  check: KnowledgeCheck,
  selectedOptionId: string,
): CheckAttemptResult {
  const option = check.options.find((candidate) => candidate.id === selectedOptionId);
  if (!option) {
    throw new Error(
      `Option "${selectedOptionId}" not found in Knowledge Check "${check.id}"`,
    );
  }

  return {
    checkId: check.id,
    selectedOptionId: option.id,
    isCorrect: option.id === check.correctOptionId,
    feedback: option.feedback,
  };
}

export function countPassedChecks(
  lesson: Lesson,
  attempts: Readonly<Record<string, CheckAttemptResult | undefined>>,
): number {
  return lesson.knowledgeChecks.filter((check) => attempts[check.id]?.isCorrect === true).length;
}

export function isLessonComplete(
  lesson: Lesson,
  attempts: Readonly<Record<string, CheckAttemptResult | undefined>>,
): boolean {
  return (
    lesson.knowledgeChecks.length > 0 &&
    countPassedChecks(lesson, attempts) === lesson.knowledgeChecks.length
  );
}

export function createPassedAttempts(
  lesson: Lesson,
): Record<string, CheckAttemptResult> {
  const attempts: Record<string, CheckAttemptResult> = {};
  for (const check of lesson.knowledgeChecks) {
    attempts[check.id] = evaluateKnowledgeCheck(check, check.correctOptionId);
  }
  return attempts;
}
