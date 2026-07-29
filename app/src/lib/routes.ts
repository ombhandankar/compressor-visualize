export interface StopMeta {
  id: number;
  slug: string;
  act: 1 | 2 | 3 | 4;
  actTitle: string;
  question: string;
  nextQuestion?: string;
}

export const ACTS = [
  { id: 1 as const, title: 'The Block', stopIds: [0, 1] },
  { id: 2 as const, title: 'The Guess', stopIds: [2, 3, 4, 5] },
  { id: 3 as const, title: 'The Shrink', stopIds: [6, 7, 8, 9] },
  { id: 4 as const, title: 'The Loop', stopIds: [10, 11] },
];

export const STOPS: StopMeta[] = [
  { id: 0, slug: '0', act: 1, actTitle: 'The Block', question: 'Where are we?', nextQuestion: 'What is this macroblock?' },
  { id: 1, slug: '1', act: 1, actTitle: 'The Block', question: 'What is this macroblock?', nextQuestion: 'Has the encoder seen this before?' },
  { id: 2, slug: '2', act: 2, actTitle: 'The Guess', question: 'Has the encoder seen this before?', nextQuestion: 'The best match isn\'t on the pixel grid.' },
  { id: 3, slug: '3', act: 2, actTitle: 'The Guess', question: 'The best match isn\'t on the pixel grid.', nextQuestion: 'What else could it have done?' },
  { id: 4, slug: '4', act: 2, actTitle: 'The Guess', question: 'What else could it have done?', nextQuestion: 'What\'s left after guessing?' },
  { id: 5, slug: '5', act: 2, actTitle: 'The Guess', question: 'What\'s left after guessing?', nextQuestion: 'Why rewrite it in a better basis?' },
  { id: 6, slug: '6', act: 3, actTitle: 'The Shrink', question: 'Why rewrite it in a better basis?', nextQuestion: 'Why can we throw information away?' },
  { id: 7, slug: '7', act: 3, actTitle: 'The Shrink', question: 'Why can we throw information away?', nextQuestion: 'What actually gets written down?' },
  { id: 8, slug: '8', act: 3, actTitle: 'The Shrink', question: 'What actually gets written down?' },
  { id: 9, slug: '9', act: 3, actTitle: 'The Shrink', question: 'How do symbols become bits?' },
  { id: 10, slug: '10', act: 4, actTitle: 'The Loop', question: 'Why does the encoder decode too?' },
  { id: 11, slug: '11', act: 4, actTitle: 'The Loop', question: 'What did it cost, and what did we learn?' },
];

export const STOP_IDS = STOPS.map((s) => s.id);

export function getStop(id: number): StopMeta | undefined {
  return STOPS.find((s) => s.id === id);
}

export function parseStopParam(param: string | undefined): number | null {
  if (!param) return null;
  const id = Number(param);
  if (!Number.isInteger(id) || id < 0 || id > 11) return null;
  return id;
}
