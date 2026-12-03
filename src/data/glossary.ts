// Human-written glossary terms only. Write definitions in your own words;
// do not generate entries. The page renders an empty state until terms exist.

export interface GlossaryTerm {
  term: string;
  definition: string;
  aliases?: string[];
}

export const glossary: GlossaryTerm[] = [];
