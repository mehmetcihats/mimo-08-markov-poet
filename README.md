# 08 — Markov Poet

A Markov-chain text generator with a corpus library, tunable n-gram order, sentence-aware
sampling, and a transition heatmap that reveals what the model has actually learned.

## What's interesting

- **Custom tokenizer + trainer** in `lib/markov.ts`. Words and punctuation are tokenized
  separately so the generator can place commas and periods naturally. The transition table is
  a `Map<prefix, Map<token, count>>` keyed on `\u0001`-joined prefixes.
- **Sentence-aware starts.** Prefixes that follow `.`, `!`, or `?` are recorded as candidate
  starts, so generated text begins on word boundaries rather than mid-sentence.
- **Weighted random sampling** with a manual cumulative-distribution scan — no library calls.
- **Top-K transition heatmap.** For the most-frequent prefixes, the next-token distribution is
  rendered as a row of color-graded chips (opacity scales with probability).
- **Corpus library** with seeded examples (haiku, tech wisdom, noir) plus add/delete + custom
  paste-in corpora persisted to localStorage.
