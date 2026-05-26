export interface Corpus {
  id: string;
  name: string;
  text: string;
}

export interface MarkovModel {
  order: number;
  // map: prefix-tuple-joined-by-\u0001 -> { token -> count }
  table: Record<string, Record<string, number>>;
  starts: string[]; // candidate start prefixes
}
