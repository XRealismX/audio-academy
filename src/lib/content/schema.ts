import type { Component } from 'svelte';
import type { InlineExamplePreset } from '../audio/inlineExamples';

export type ExplainerBlock =
  | { readonly kind: 'paragraph'; readonly text: string }
  | { readonly kind: 'callout'; readonly title: string; readonly text: string }
  | { readonly kind: 'diagram'; readonly title: string; readonly caption: string; readonly svg: string };

export interface WidgetProps {
  readonly title: string;
  readonly description: string;
}

export interface WidgetSlot extends WidgetProps {
  readonly id: string;
  readonly component?: Component<WidgetProps>;
}

export interface KnowledgeCheckOption {
  readonly id: string;
  readonly label: string;
  readonly feedback: string;
}

export interface KnowledgeCheck {
  readonly id: string;
  readonly prompt: string;
  readonly options: readonly KnowledgeCheckOption[];
  readonly correctOptionId: string;
}

export interface AudioExampleBlock {
  readonly kind: 'audio-example';
  readonly id: string;
  readonly title: string;
  readonly caption: string;
  readonly preset: InlineExamplePreset;
  readonly beforeLabel: string;
  readonly afterLabel: string;
}

export type LessonBlock =
  | ExplainerBlock
  | AudioExampleBlock
  | { readonly kind: 'widget'; readonly widget: WidgetSlot };

export interface Lesson {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly explainer: readonly ExplainerBlock[];
  readonly widgets: readonly WidgetSlot[];
  readonly blocks?: readonly LessonBlock[];
  readonly knowledgeChecks: readonly KnowledgeCheck[];
}

export function getLessonBlocks(lesson: Lesson): readonly LessonBlock[] {
  if (lesson.blocks && lesson.blocks.length > 0) {
    return lesson.blocks;
  }
  return [
    ...lesson.explainer,
    ...lesson.widgets.map((widget) => ({ kind: 'widget' as const, widget })),
  ];
}

export function withInlineExample(
  explainer: readonly ExplainerBlock[],
  example: Omit<AudioExampleBlock, 'kind'>,
  widgets: readonly WidgetSlot[],
  insertAt = 2,
): readonly LessonBlock[] {
  const idx = Math.max(0, Math.min(explainer.length, insertAt));
  return [
    ...explainer.slice(0, idx),
    { kind: 'audio-example', ...example },
    ...explainer.slice(idx),
    ...widgets.map((widget) => ({ kind: 'widget' as const, widget })),
  ];
}

export interface BadgeDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
}

export interface ModuleCompletionAward {
  readonly xp: number;
  readonly badge: BadgeDefinition;
}

export interface Module {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly lessons: readonly Lesson[];
  readonly completionAward: ModuleCompletionAward;
}

export interface Path {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly moduleIds: readonly string[];
  readonly completionBadge: BadgeDefinition;
}
