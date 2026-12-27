import type { Component } from 'svelte';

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

export interface Lesson {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly explainer: readonly ExplainerBlock[];
  readonly widgets: readonly WidgetSlot[];
  readonly knowledgeChecks: readonly KnowledgeCheck[];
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
