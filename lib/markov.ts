import type { MarkovModel } from "./types";

const SEP = "\u0001";

export function tokenize(text: string): string[] {
  // word + punctuation tokens, kept simple
  const out: string[] = [];
  const re = /[A-Za-z0-9']+|[.,!?;:]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) out.push(m[0]);
  return out;
}

export function train(text: string, order: number): MarkovModel {
  const tokens = tokenize(text);
  const table: Record<string, Record<string, number>> = {};
  const starts: string[] = [];
  if (tokens.length <= order) return { order, table, starts };
  for (let i = 0; i + order < tokens.length; i++) {
    const prefix = tokens.slice(i, i + order).join(SEP);
    const next = tokens[i + order];
    if (!table[prefix]) table[prefix] = {};
    table[prefix][next] = (table[prefix][next] || 0) + 1;
    if (i === 0 || /^[.!?]$/.test(tokens[i - 1])) starts.push(prefix);
  }
  if (starts.length === 0 && tokens.length >= order) starts.push(tokens.slice(0, order).join(SEP));
  return { order, table, starts };
}

export function generate(model: MarkovModel, length: number, seed?: string): string {
  if (Object.keys(model.table).length === 0) return "";
  let prefix = seed && model.table[seed] ? seed : (model.starts[Math.floor(Math.random() * model.starts.length)] || Object.keys(model.table)[0]);
  const out = prefix.split(SEP);
  while (out.length < length) {
    const choices = model.table[prefix];
    if (!choices) {
      const restart = model.starts[Math.floor(Math.random() * model.starts.length)];
      if (!restart) break;
      prefix = restart;
      out.push(...prefix.split(SEP));
      continue;
    }
    let total = 0;
    for (const k of Object.keys(choices)) total += choices[k];
    let r = Math.random() * total;
    let chosen = Object.keys(choices)[0];
    for (const k of Object.keys(choices)) {
      r -= choices[k];
      if (r <= 0) { chosen = k; break; }
    }
    out.push(chosen);
    const tail = out.slice(out.length - model.order);
    prefix = tail.join(SEP);
  }
  // pretty-join: no space before punctuation
  let result = "";
  for (const t of out) {
    if (/^[.,!?;:]$/.test(t) || result.length === 0) result += t;
    else result += " " + t;
  }
  return result;
}

// Top-K transitions with counts, sorted; for the heatmap.
export function topTransitions(model: MarkovModel, limit = 12): { prefix: string[]; rows: { token: string; count: number; pct: number }[] }[] {
  const out: { prefix: string[]; rows: { token: string; count: number; pct: number }[] }[] = [];
  // sort prefixes by total occurrences
  const totals = Object.entries(model.table).map(([k, v]) => {
    let s = 0;
    for (const c of Object.values(v)) s += c;
    return { k, total: s };
  });
  totals.sort((a, b) => b.total - a.total);
  for (const { k, total } of totals.slice(0, limit)) {
    const choices = model.table[k];
    const rows = Object.entries(choices)
      .map(([token, count]) => ({ token, count, pct: count / total }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
    out.push({ prefix: k.split(SEP), rows });
  }
  return out;
}
