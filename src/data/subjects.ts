// The site starts with one shelf. More subjects are added only when they have
// a real course or library entry; empty placeholders do not ship.
export interface Subject {
  id: string;
  title: string;
  /** One sentence for cards and page heads. */
  blurb: string;
  /** Pixel sprite name from src/lib/sprites.ts. */
  sprite: string;
}

export const subjects: Subject[] = [
  {
    id: 'inference',
    title: 'Inference',
    blurb: 'Prefill, decode, KV cache, rooflines, batching, and serving.',
    sprite: 'inference',
  },
];

export const subjectIds = subjects.map((s) => s.id);
export const subjectById = (id: string) => subjects.find((s) => s.id === id);
export const subjectTitle = (id: string) => subjectById(id)?.title ?? id;
