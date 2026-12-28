import { getContext, setContext } from 'svelte';

export interface LessonAnnotationContext {
  readonly getCurrentLessonId: () => string;
  readonly getOnSelectLesson: () => ((lessonId: string) => void) | undefined;
}

const LESSON_ANNOTATION_CONTEXT_KEY = Symbol('audio-academy-lesson-annotation');

export function setLessonAnnotationContext(context: LessonAnnotationContext): void {
  setContext(LESSON_ANNOTATION_CONTEXT_KEY, context);
}

export function getLessonAnnotationContext(): LessonAnnotationContext | undefined {
  return getContext<LessonAnnotationContext | undefined>(LESSON_ANNOTATION_CONTEXT_KEY);
}
