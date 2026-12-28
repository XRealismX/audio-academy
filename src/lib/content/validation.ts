import { getLessonBlocks, type Module } from './schema';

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

      const optionIds = new Set<string>();
      for (const option of check.options) {
        if (optionIds.has(option.id)) {
          errors.push(`Knowledge Check "${check.id}" has duplicate option ID "${option.id}".`);
        }
        optionIds.add(option.id);

        if (option.feedback.trim().length === 0) {
          errors.push(
            `Knowledge Check "${check.id}" option "${option.id}" must include non-empty feedback.`,
          );
        }
      }

      if (!optionIds.has(check.correctOptionId)) {
        errors.push(
          `Knowledge Check "${check.id}" correctOptionId "${check.correctOptionId}" does not match any option.`,
        );
      }
    }
  }

  return errors;
}
