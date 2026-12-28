import type { Component } from 'svelte';
import type { GoalEvaluation } from '../audio/effectRunner';
import type { InlineExamplePreset } from '../audio/inlineExamples';

export type ExplainerBlock =
  | { readonly kind: 'paragraph'; readonly text: string }
  | { readonly kind: 'callout'; readonly title: string; readonly text: string }
  | { readonly kind: 'diagram'; readonly title: string; readonly caption: string; readonly svg: string };

export interface WidgetProps {
  readonly title: string;
  readonly description: string;
  readonly onGoalChange?: (goal: GoalEvaluation) => void;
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

export interface MultipleChoiceCheck {
  readonly kind?: 'multiple-choice';
  readonly id: string;
  readonly prompt: string;
  readonly options: readonly KnowledgeCheckOption[];
  readonly correctOptionId: string;
}

export interface OrderingItem {
  readonly id: string;
  readonly label: string;
}

export interface OrderingCheck {
  readonly kind: 'ordering';
  readonly id: string;
  readonly prompt: string;
  readonly items: readonly OrderingItem[];
  readonly correctOrder: readonly string[];
  readonly correctFeedback: string;
  readonly incorrectFeedback: string;
}

export interface MatchingPair {
  readonly id: string;
  readonly prompt: string;
  readonly answer: string;
}

export interface MatchingCheck {
  readonly kind: 'matching';
  readonly id: string;
  readonly prompt: string;
  readonly pairs: readonly MatchingPair[];
  readonly correctFeedback: string;
  readonly incorrectFeedback: string;
}

export interface TrueFalseCheck {
  readonly kind: 'true-false';
  readonly id: string;
  readonly prompt: string;
  readonly isTrue: boolean;
  readonly correctionOptions?: readonly KnowledgeCheckOption[];
  readonly correctCorrectionId?: string;
  readonly correctFeedback: string;
  readonly incorrectFeedback: string;
}

export interface ScenarioCheck {
  readonly kind: 'scenario';
  readonly id: string;
  readonly prompt: string;
  readonly scenario: string;
  readonly options: readonly KnowledgeCheckOption[];
  readonly correctOptionId: string;
}

export interface NumericAnswerSpec {
  readonly target: number;
  readonly tolerance: number;
}

export interface FillInBlankCheck {
  readonly kind: 'fill-in-blank';
  readonly id: string;
  readonly prompt: string;
  readonly acceptedAnswers?: readonly string[];
  readonly numericAnswer?: NumericAnswerSpec;
  readonly unit?: string;
  readonly placeholder?: string;
  readonly correctFeedback: string;
  readonly incorrectFeedback: string;
}

export type KnowledgeCheck =
  | MultipleChoiceCheck
  | OrderingCheck
  | MatchingCheck
  | TrueFalseCheck
  | ScenarioCheck
  | FillInBlankCheck;

export interface ScenarioAppliedChallenge {
  readonly kind: 'scenario';
  readonly id: string;
  readonly title: string;
  readonly prompt: string;
  readonly scenario: string;
  readonly options: readonly KnowledgeCheckOption[];
  readonly correctOptionId: string;
}

export interface WidgetAppliedChallenge {
  readonly kind: 'widget';
  readonly id: string;
  readonly title: string;
  readonly prompt: string;
  readonly widgetId: string;
  readonly passFeedback: string;
  readonly failFeedback: string;
}

export type AppliedChallenge = ScenarioAppliedChallenge | WidgetAppliedChallenge;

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
  readonly appliedChallenge?: AppliedChallenge;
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

export function isMultipleChoiceCheck(check: KnowledgeCheck): check is MultipleChoiceCheck {
  return check.kind === undefined || check.kind === 'multiple-choice';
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
