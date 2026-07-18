import type { CommStyle } from '../vault/types';

export type QuestionType = 'text' | 'textarea' | 'people' | 'styles';

export interface Question {
  id: 'name' | 'doing' | 'people' | 'workingOn' | 'styles';
  type: QuestionType;
  prompt: string;
  helper?: string;
}

export interface StyleOption {
  label: string;
  value: CommStyle;
}

export const styleOptions: StyleOption[] = [
  { label: 'Short & direct', value: 'short-direct' },
  { label: 'Warm & encouraging', value: 'warm-encouraging' },
  { label: 'Detailed & thorough', value: 'detailed-thorough' },
  { label: 'Casual', value: 'casual' },
  { label: 'No fluff', value: 'no-fluff' },
  { label: "Explain like I'm new to this", value: 'explain-simply' },
];

export const questions: Question[] = [
  {
    id: 'name',
    type: 'text',
    prompt: 'What should I call you?',
  },
  {
    id: 'doing',
    type: 'textarea',
    prompt: 'In a sentence or two, what do you do?',
    helper: 'Your work, or how you spend your days.',
  },
  {
    id: 'people',
    type: 'people',
    prompt: 'Who are the important people in your life I should keep in mind?',
    helper: 'Add a name and who they are. Optional — skip if you like.',
  },
  {
    id: 'workingOn',
    type: 'textarea',
    prompt: "What's one thing you're trying to make progress on right now?",
  },
  {
    id: 'styles',
    type: 'styles',
    prompt: 'How do you like AI to talk to you?',
    helper: 'Pick as many as feel right.',
  },
];
