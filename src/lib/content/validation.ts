import { getLessonBlocks, isMultipleChoiceCheck, type Module } from './schema';

function validateOptions(
  ownerLabel: string,
  options: readonly { id: string; feedback: string }[],
  correctOptionId: string,
  errors: string[],
): void {
  const optionIds = new Set<string>();
  for (const option of options) {
    if (optionIds.has(option.id)) {
      errors.push(`${ownerLabel} has duplicate option ID "${option.id}".`);
    }
    optionIds.add(option.id);
    if (option.feedback.trim().length === 0) {
      errors.push(`${ownerLabel} option "${option.id}" must include non-empty feedback.`);
    }
  }
  if (!optionIds.has(correctOptionId)) {
    errors.push(`${ownerLabel} correctOptionId "${correctOptionId}" does not match any option.`);
  }
}

export function validateModule(module: Module): readonly string[] {
  const errors: string[] = [];

  if (!Number.isInteger(module.completionAward.xp) || module.completionAward.xp < 0) {
    errors.push(`Module "${module.id}" completionAward.xp must be a non-negative integer.`);
  }

  const rewardBadge = module.completionAward.badge;
  if (
    rewardBadge.id.trim().length === 0 ||
    rewardBadge.name.trim().length === 0 ||
    rewardBadge.description.trim().length === 0
  ) {
    errors.push(
      `Module "${module.id}" completionAward.badge must define non-empty id, name, and description.`,
    );
  }

  const seenLessonIds = new Set<string>();
  for (const lesson of module.lessons) {
    if (seenLessonIds.has(lesson.id)) {
      errors.push(`Module "${module.id}" has duplicate Lesson ID "${lesson.id}".`);
    }
    seenLessonIds.add(lesson.id);

    for (const block of getLessonBlocks(lesson)) {
      if (block.kind === 'diagram') {
        const markup = block.svg.trim().toLowerCase();
        if (!markup.startsWith('<svg') || !markup.endsWith('</svg>')) {
          errors.push(`Lesson "${lesson.id}" diagram "${block.title}" is missing <svg> markup.`);
        }
      }
    }

    if (lesson.knowledgeChecks.length === 0) {
      errors.push(`Lesson "${lesson.id}" must include at least one Knowledge Check.`);
    }

    const seenCheckIds = new Set<string>();
    for (const check of lesson.knowledgeChecks) {
      if (seenCheckIds.has(check.id)) {
        errors.push(`Lesson "${lesson.id}" has duplicate Knowledge Check ID "${check.id}".`);
      }
      seenCheckIds.add(check.id);

      const label = `Knowledge Check "${check.id}"`;
      if (isMultipleChoiceCheck(check) || check.kind === 'scenario') {
        validateOptions(label, check.options, check.correctOptionId, errors);
      } else if (check.kind === 'ordering') {
        const ids = new Set(check.items.map((item) => item.id));
        const orderIds = new Set(check.correctOrder);
        const orderMatchesItems =
          ids.size === check.items.length &&
          check.correctOrder.length === check.items.length &&
          orderIds.size === check.correctOrder.length &&
          check.correctOrder.every((id) => ids.has(id));
        if (!orderMatchesItems) {
          errors.push(`${label} ordering items and correctOrder must match uniquely.`);
        }
        if (
          check.correctFeedback.trim().length === 0 ||
          check.incorrectFeedback.trim().length === 0
        ) {
          errors.push(`${label} must include non-empty feedback.`);
        }
      } else if (check.kind === 'matching') {
        const ids = new Set(check.pairs.map((p) => p.id));
        if (ids.size !== check.pairs.length || check.pairs.length < 2) {
          errors.push(`${label} matching must define at least 2 unique pairs.`);
        }
        if (
          check.correctFeedback.trim().length === 0 ||
          check.incorrectFeedback.trim().length === 0
        ) {
          errors.push(`${label} must include non-empty feedback.`);
        }
      } else if (check.kind === 'true-false') {
        if (
          check.correctFeedback.trim().length === 0 ||
          check.incorrectFeedback.trim().length === 0
        ) {
          errors.push(`${label} must include non-empty feedback.`);
        }
        const hasOptions = check.correctionOptions !== undefined;
        const hasCorrectId = check.correctCorrectionId !== undefined;
        if (!check.isTrue && hasOptions !== hasCorrectId) {
          errors.push(
            `${label} correction must provide both correctionOptions and correctCorrectionId.`,
          );
        } else if (!check.isTrue && check.correctionOptions && check.correctCorrectionId) {
          validateOptions(
            `${label} correction`,
            check.correctionOptions,
            check.correctCorrectionId,
            errors,
          );
        }
      } else if (check.kind === 'fill-in-blank') {
        const hasText = (check.acceptedAnswers?.length ?? 0) > 0;
        const hasNum = check.numericAnswer !== undefined;
        if (!hasText && !hasNum) {
          errors.push(`${label} must define acceptedAnswers or numericAnswer.`);
        }
        if (
          check.correctFeedback.trim().length === 0 ||
          check.incorrectFeedback.trim().length === 0
        ) {
          errors.push(`${label} must include non-empty feedback.`);
        }
      }
    }

    if (lesson.appliedChallenge) {
      const ch = lesson.appliedChallenge;
      if (ch.kind === 'scenario') {
        validateOptions(`Applied Challenge "${ch.id}"`, ch.options, ch.correctOptionId, errors);
      } else {
        const widgetIds = new Set(lesson.widgets.map((w) => w.id));
        for (const block of getLessonBlocks(lesson)) {
          if (block.kind === 'widget') {
            widgetIds.add(block.widget.id);
          }
        }
        if (!widgetIds.has(ch.widgetId)) {
          errors.push(
            `Applied Challenge "${ch.id}" widgetId "${ch.widgetId}" does not match any Widget in Lesson "${lesson.id}".`,
          );
        }
        if (ch.passFeedback.trim().length === 0 || ch.failFeedback.trim().length === 0) {
          errors.push(`Applied Challenge "${ch.id}" must include non-empty feedback.`);
        }
      }
    }
  }

  if (module.bonusChallenge) {
    const bonus = module.bonusChallenge;
    if (bonus.kind === 'scenario') {
      validateOptions(`Bonus Challenge "${bonus.id}"`, bonus.options, bonus.correctOptionId, errors);
    } else {
      const lastLesson = module.lessons[module.lessons.length - 1];
      const widgetIds = new Set<string>();
      if (lastLesson) {
        for (const w of lastLesson.widgets) {
          widgetIds.add(w.id);
        }
        for (const block of getLessonBlocks(lastLesson)) {
          if (block.kind === 'widget') {
            widgetIds.add(block.widget.id);
          }
        }
      }
      if (!widgetIds.has(bonus.widgetId)) {
        errors.push(
          `Bonus Challenge "${bonus.id}" widgetId "${bonus.widgetId}" does not match any Widget in the final Lesson of Module "${module.id}".`,
        );
      }
      if (bonus.passFeedback.trim().length === 0 || bonus.failFeedback.trim().length === 0) {
        errors.push(`Bonus Challenge "${bonus.id}" must include non-empty feedback.`);
      }
    }
  }

  return errors;
}
