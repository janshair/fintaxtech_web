import type { DiagramServiceId } from '../lib/types';

export const serviceMotion: Record<DiagramServiceId, { outcomeLabel: string; steps: string[] }> = {
  branding: {
    outcomeLabel: 'From identity to a visual system and business materials.',
    steps: ['Identity', 'Visual system', 'Business materials'],
  },
  websites: {
    outcomeLabel: 'A visitor arrives, understands the offer, and enquires, books or buys.',
    steps: ['Visitor arrives', 'Understands the offer', 'Enquires, books or buys'],
  },
  'mobile-apps': {
    outcomeLabel: 'Open the app, complete a useful task and receive confirmation.',
    steps: ['Open app', 'Complete a useful task', 'Receive confirmation'],
  },
  'ai-automation': {
    outcomeLabel: 'Input passes through AI-assisted processing, human review and approved output.',
    steps: ['Input', 'AI-assisted processing', 'Human review', 'Approved output'],
  },
};
