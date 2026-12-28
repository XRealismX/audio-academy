import type { GoalEvaluation } from '../audio/effectRunner';
import {
  isMultipleChoiceCheck,
  type AppliedChallenge,
  type FillInBlankCheck,
  type KnowledgeCheck,
  type KnowledgeCheckOption,
  type Lesson,
  type MatchingCheck,
  type MultipleChoiceCheck,
  type OrderingCheck,
  type ScenarioAppliedChallenge,
  type ScenarioCheck,
  type TrueFalseCheck,
} from './schema';

export interface CheckAttemptResult {
  readonly checkId: string;
  readonly selectedOptionId?: string;
  readonly isCorrect: boolean;
  readonly feedback: string;
}

export interface AppliedChallengeAttempt {
  readonly challengeId: string;
  readonly selectedOptionId?: string;
  readonly isCorrect: boolean;
  readonly feedback: string;
}

export function evaluateMultipleChoice(
  check: MultipleChoiceCheck | ScenarioCheck | ScenarioAppliedChallenge,
  selectedOptionId: string,
): CheckAttemptResult {
  const option = check.options.find((candidate) => candidate.id === selectedOptionId);
  if (!option) {
    throw new Error(`Option "${selectedOptionId}" not found in Knowledge Check "${check.id}"`);
  }
  return {
    checkId: check.id,
    selectedOptionId: option.id,
    isCorrect: option.id === check.correctOptionId,
    feedback: option.feedback,
  };
}

export function evaluateOrderingCheck(
  check: OrderingCheck,
  submittedOrder: readonly string[],
): CheckAttemptResult {
  const matches =
    submittedOrder.length === check.correctOrder.length &&
    submittedOrder.every((itemId, idx) => itemId === check.correctOrder[idx]);
  return {
    checkId: check.id,
    isCorrect: matches,
    feedback: matches ? check.correctFeedback : check.incorrectFeedback,
  };
}

export function evaluateMatchingCheck(
  check: MatchingCheck,
  submittedPairs: Readonly<Record<string, string>>,
): CheckAttemptResult {
  const matches = check.pairs.every((pair) => submittedPairs[pair.id] === pair.answer);
  return {
    checkId: check.id,
    isCorrect: matches,
    feedback: matches ? check.correctFeedback : check.incorrectFeedback,
  };
}

export function evaluateTrueFalseCheck(
  check: TrueFalseCheck,
  selectedValue: boolean,
  selectedCorrectionId?: string,
): CheckAttemptResult {
  if (selectedValue !== check.isTrue) {
    return {
      checkId: check.id,
      selectedOptionId: selectedCorrectionId,
      isCorrect: false,
      feedback: check.incorrectFeedback,
    };
  }
  if (!check.isTrue && check.correctionOptions && check.correctCorrectionId) {
    const picked = check.correctionOptions.find((o) => o.id === selectedCorrectionId);
    if (!picked) {
      return {
        checkId: check.id,
        isCorrect: false,
        feedback: 'Good catch that the statement is false. Pick the matching correction below.',
      };
    }
    return {
      checkId: check.id,
      selectedOptionId: picked.id,
      isCorrect: picked.id === check.correctCorrectionId,
      feedback: picked.feedback,
    };
  }
  return {
    checkId: check.id,
    isCorrect: true,
    feedback: check.correctFeedback,
  };
}

export function evaluateFillInBlankCheck(
  check: FillInBlankCheck,
  rawAnswer: string,
): CheckAttemptResult {
  const trimmed = rawAnswer.trim();
  if (trimmed.length === 0) {
    return {
      checkId: check.id,
      isCorrect: false,
      feedback: check.incorrectFeedback,
    };
  }

  let isCorrect = false;
  if (check.numericAnswer) {
    const unitStripped = check.unit
      ? trimmed.replace(new RegExp(`\\s*${check.unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'), '').trim()
      : trimmed;
    const numericToken = unitStripped.match(/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/);
    if (numericToken) {
      const numeric = Number(numericToken[0]);
      if (Number.isFinite(numeric)) {
        isCorrect = Math.abs(numeric - check.numericAnswer.target) <= check.numericAnswer.tolerance;
      }
    }
  } else if (check.acceptedAnswers && check.acceptedAnswers.length > 0) {
    const normalized = trimmed.toLowerCase();
    isCorrect = check.acceptedAnswers.some((ans) => ans.trim().toLowerCase() === normalized);
  }

  return {
    checkId: check.id,
    isCorrect,
    feedback: isCorrect ? check.correctFeedback : check.incorrectFeedback,
  };
}

export function evaluateKnowledgeCheck(
  check: KnowledgeCheck,
  selectedOptionId: string,
): CheckAttemptResult {
  if (isMultipleChoiceCheck(check) || check.kind === 'scenario') {
    return evaluateMultipleChoice(check, selectedOptionId);
  }
  if (check.kind === 'fill-in-blank') {
    return evaluateFillInBlankCheck(check, selectedOptionId);
  }
  throw new Error(`Use the specific evaluator for Knowledge Check kind "${check.kind}".`);
}

export function evaluateAppliedChallenge(
  challenge: AppliedChallenge,
  input: { readonly selectedOptionId?: string; readonly widgetGoal?: GoalEvaluation },
): AppliedChallengeAttempt {
  if (challenge.kind === 'scenario') {
    if (!input.selectedOptionId) {
      return {
        challengeId: challenge.id,
        isCorrect: false,
        feedback: 'Choose an option to verify your diagnosis.',
      };
    }
    const result = evaluateMultipleChoice(challenge, input.selectedOptionId);
    return {
      challengeId: challenge.id,
      selectedOptionId: result.selectedOptionId,
      isCorrect: result.isCorrect,
      feedback: result.feedback,
    };
  }

  const achieved = input.widgetGoal?.status === 'achieved';
  return {
    challengeId: challenge.id,
    isCorrect: achieved,
    feedback: achieved
      ? challenge.passFeedback
      : input.widgetGoal?.message
        ? `${challenge.failFeedback} Hint: ${input.widgetGoal.message}`
        : challenge.failFeedback,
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
  challengeAttempt?: AppliedChallengeAttempt | null,
): boolean {
  const checksPassed =
    lesson.knowledgeChecks.length > 0 &&
    countPassedChecks(lesson, attempts) === lesson.knowledgeChecks.length;
  if (!checksPassed) {
    return false;
  }
  if (!lesson.appliedChallenge) {
    return true;
  }
  return challengeAttempt?.isCorrect === true;
}

export function createPassedAttempts(lesson: Lesson): Record<string, CheckAttemptResult> {
  const attempts: Record<string, CheckAttemptResult> = {};
  for (const check of lesson.knowledgeChecks) {
    if (isMultipleChoiceCheck(check) || check.kind === 'scenario') {
      attempts[check.id] = evaluateMultipleChoice(check, check.correctOptionId);
    } else if (check.kind === 'ordering') {
      attempts[check.id] = evaluateOrderingCheck(check, check.correctOrder);
    } else if (check.kind === 'matching') {
      const pairs: Record<string, string> = {};
      for (const pair of check.pairs) pairs[pair.id] = pair.answer;
      attempts[check.id] = evaluateMatchingCheck(check, pairs);
    } else if (check.kind === 'true-false') {
      attempts[check.id] = evaluateTrueFalseCheck(
        check,
        check.isTrue,
        check.correctCorrectionId,
      );
    } else if (check.kind === 'fill-in-blank') {
      attempts[check.id] = {
        checkId: check.id,
        isCorrect: true,
        feedback: check.correctFeedback,
      };
    }
  }
  return attempts;
}

export function createPassedAppliedChallengeAttempt(
  challenge: AppliedChallenge,
): AppliedChallengeAttempt {
  if (challenge.kind === 'scenario') {
    const res = evaluateMultipleChoice(challenge, challenge.correctOptionId);
    return {
      challengeId: challenge.id,
      selectedOptionId: res.selectedOptionId,
      isCorrect: true,
      feedback: res.feedback,
    };
  }
  return {
    challengeId: challenge.id,
    isCorrect: true,
    feedback: challenge.passFeedback,
  };
}

export function shuffleKnowledgeCheckOptions(
  options: readonly KnowledgeCheckOption[],
  rng: () => number = Math.random,
): readonly KnowledgeCheckOption[] {
  const copy = [...options];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
