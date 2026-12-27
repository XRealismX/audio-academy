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

export function isLessonComplete(
  lesson: Lesson,
  attempts: Readonly<Record<string, CheckAttemptResult | undefined>>,
): boolean {
  if (lesson.knowledgeChecks.length === 0) {
    return false;
  }

  return lesson.knowledgeChecks.every((check) => attempts[check.id]?.isCorrect === true);
}
