export interface InstallGuide {
  id: 'chatgpt' | 'claude' | 'gemini' | 'other';
  name: string;
  steps: string[];
}

export const installGuides: InstallGuide[] = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    steps: [
      'Open ChatGPT → your profile → "Customize ChatGPT" (Custom Instructions).',
      'Paste your Context Block into the "What would you like ChatGPT to know about you?" box.',
      'Save. (Alternatively, create a Project and put it in the project instructions.)',
    ],
  },
  {
    id: 'claude',
    name: 'Claude',
    steps: [
      'Create a new Project (or open an existing one).',
      "Open the Project's \"instructions\" / custom instructions.",
      'Paste your Context Block and save — it applies to every chat in that Project.',
    ],
  },
  {
    id: 'gemini',
    name: 'Gemini',
    steps: [
      'Open Gemini → Settings → "Personal context" (on older versions this may still be called something else — or create a Gem instead).',
      'Paste your Context Block there, or into your Gem\'s instructions.',
      'Save.',
    ],
  },
  {
    id: 'other',
    name: 'Another AI',
    steps: [
      'Copy your Context Block.',
      'Paste it at the start of a new chat.',
      'If the tool has a "custom instructions", "system prompt", or "memory" setting, paste it there instead so it sticks.',
    ],
  },
];
