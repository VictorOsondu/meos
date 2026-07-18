import type { CommStyle } from '../vault/types';

export type QuestionType = 'text' | 'textarea' | 'people' | 'styles';

export type Session = 1 | 2 | 3;

export interface Question {
  id:
    | 'name'
    | 'doing'
    | 'people'
    | 'workingOn'
    | 'styles'
    | 'goals'
    | 'rightNow'
    | 'boundaries'
    | 'values';
  type: QuestionType;
  session: Session;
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

export const sessionLabels: Record<Session, string> = {
  1: 'About you',
  2: 'Your goals',
  3: 'Your style & boundaries',
};

export const questions: Question[] = [
  {
    id: 'name',
    type: 'text',
    session: 1,
    prompt: 'What should I call you?',
  },
  {
    id: 'doing',
    type: 'textarea',
    session: 1,
    prompt: 'In a sentence or two, what do you do?',
    helper: 'Your work, or how you spend your days.',
  },
  {
    id: 'people',
    type: 'people',
    session: 1,
    prompt: 'Who are the important people in your life I should keep in mind?',
    helper: 'Add a name and who they are. Optional — skip if you like.',
  },
  {
    id: 'workingOn',
    type: 'textarea',
    session: 1,
    prompt: "What's one thing you're trying to make progress on right now?",
  },
  {
    id: 'styles',
    type: 'styles',
    session: 1,
    prompt: 'How do you like AI to talk to you?',
    helper: 'Pick as many as feel right.',
  },
  {
    id: 'goals',
    type: 'textarea',
    session: 2,
    prompt: 'Thinking about the next year — what would make it a great one?',
    helper:
      'Work and life. Also mention any big decisions or projects on your plate.',
  },
  {
    id: 'rightNow',
    type: 'textarea',
    session: 2,
    prompt:
      "What's hard or stressful right now that you'd like help staying on top of?",
  },
  {
    id: 'boundaries',
    type: 'textarea',
    session: 3,
    prompt: "Anything you don't want from AI?",
    helper:
      'e.g. don’t be preachy, don’t over-explain, no medical or legal advice.',
  },
  {
    id: 'values',
    type: 'textarea',
    session: 3,
    prompt: 'What matters to you? Any values or principles that should guide advice?',
  },
];
