import type { Lesson, Module, Path } from './schema';

export type LessonPathState = 'completed' | 'unlocked' | 'locked';

export function resolvePathModules(path: Path, modules: readonly Module[]): readonly Module[] {
  const moduleById = new Map(modules.map((module) => [module.id, module]));
  const seen = new Set<string>();
  const ordered: Module[] = [];
  for (const moduleId of path.moduleIds) {
    if (seen.has(moduleId)) {
      continue;
    }
    seen.add(moduleId);
    const found = moduleById.get(moduleId);
    if (found) {
      ordered.push(found);
    }
  }
  return ordered;
}

export function isPathFullyResolved(path: Path, modules: readonly Module[]): boolean {
  if (path.moduleIds.length === 0) {
    return false;
  }
  const availableIds = new Set(modules.map((module) => module.id));
  return path.moduleIds.every((moduleId) => availableIds.has(moduleId));
}

export function getOrderedPathLessons(path: Path, modules: readonly Module[]): readonly Lesson[] {
  return resolvePathModules(path, modules).flatMap((module) => module.lessons);
}

export function getLessonPathState(
  path: Path,
  modules: readonly Module[],
  lessonId: string,
  completedLessonIds: ReadonlySet<string>,
): LessonPathState {
  if (completedLessonIds.has(lessonId)) {
    return 'completed';
  }

  const orderedLessons = getOrderedPathLessons(path, modules);
  const lessonIndex = orderedLessons.findIndex((lesson) => lesson.id === lessonId);
  if (lessonIndex === -1) {
    return 'locked';
  }

  const priorCompleted = orderedLessons
    .slice(0, lessonIndex)
    .every((lesson) => completedLessonIds.has(lesson.id));
  return priorCompleted ? 'unlocked' : 'locked';
}

export function isModuleUnlockedInPath(
  path: Path,
  modules: readonly Module[],
  moduleId: string,
  completedLessonIds: ReadonlySet<string>,
): boolean {
  const orderedModules = resolvePathModules(path, modules);
  const moduleIndex = orderedModules.findIndex((module) => module.id === moduleId);
  if (moduleIndex === -1) {
    return false;
  }

  return orderedModules
    .slice(0, moduleIndex)
    .every((module) => module.lessons.every((lesson) => completedLessonIds.has(lesson.id)));
}
