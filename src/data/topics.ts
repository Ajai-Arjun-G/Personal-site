// Blog "books": one per topic. A post joins a book via `topic` in its front matter.
export const topics = {
  notes:  { name: 'Notes',        color: 'var(--nb-red)',    blurb: 'Loose thoughts and updates.' },
  studio: { name: 'Pens & Paint', color: 'var(--nb-purple)', blurb: 'Pens, watercolours, palettes.' },
  builds: { name: 'Builds',       color: 'var(--nb-blue)',   blurb: 'Things I make with code.' },
  food:   { name: 'Food',         color: 'var(--nb-pink)',   blurb: 'Eating, baking, rating.' },
} as const;
export type TopicKey = keyof typeof topics;
