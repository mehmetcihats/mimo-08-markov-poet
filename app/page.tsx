"use client";

import { useEffect, useMemo, useState } from "react";
import type { Corpus } from "@/lib/types";
import { generate, train } from "@/lib/markov";
import { generateId, load, save } from "@/lib/storage";
import { SEED_CORPORA } from "@/lib/seeds";
import Heatmap from "@/components/Heatmap";

const STORAGE_KEY = "markov-poet-v1";

interface Persisted {
  corpora: Corpus[];
  activeId: string;
  order: number;
  length: number;
}

export default function Page() {
  const [corpora, setCorpora] = useState<Corpus[]>(SEED_CORPORA);
  const [activeId, setActiveId] = useState<string>(SEED_CORPORA[0].id);
  const [order, setOrder] = useState(2);
  const [length, setLength] = useState(60);
  const [output, setOutput] = useState("");
  const [editorText, setEditorText] = useState("");
  const [editorName, setEditorName] = useState("");

  useEffect(() => {
    const p = load<Persisted | null>(STORAGE_KEY, null);
    if (p) {
      setCorpora(p.corpora.length ? p.corpora : SEED_CORPORA);
      setActiveId(p.activeId);
      setOrder(p.order);
      setLength(p.length);
    }
  }, []);

  useEffect(() => {
    save<Persisted>(STORAGE_KEY, { corpora, activeId, order, length });
  }, [corpora, activeId, order, length]);

  const active = corpora.find((c) => c.id === activeId) ?? corpora[0];
  const model = useMemo(() => (active ? train(active.text, order) : { order, table: {}, starts: [] }), [active, order]);

  const stats = useMemo(() => {
    const totalTransitions = Object.values(model.table).reduce((s, m) => s + Object.keys(m).length, 0);
    const prefixes = Object.keys(model.table).length;
    const tokens = active ? active.text.split(/\s+/).filter(Boolean).length : 0;
    return { totalTransitions, prefixes, tokens };
  }, [model, active]);

  const doGenerate = () => {
    setOutput(generate(model, length));
  };

  const addCorpus = () => {
    if (!editorName.trim() || !editorText.trim()) return;
    const c: Corpus = { id: generateId(), name: editorName.trim(), text: editorText };
    setCorpora((cs) => [...cs, c]);
    setActiveId(c.id);
    setEditorName("");
    setEditorText("");
  };

  const deleteCorpus = (id: string) => {
    if (corpora.length <= 1) return;
    setCorpora((cs) => {
      const next = cs.filter((c) => c.id !== id);
      if (id === activeId) setActiveId(next[0].id);
      return next;
    });
  };

  return (
    <main className="mx-auto max-w-6xl p-6 space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-slate-100">Markov Poet</h1>
        <p className="text-sm text-slate-400">
          n-gram text generator. Train on any corpus, tune the order, peek at the transition heatmap, and write nonsense that almost makes sense.
        </p>
      </header>

      <section className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6">
        <aside className="tool-card space-y-3">
          <h2 className="text-sm font-semibold text-slate-200">Corpora</h2>
          <div className="space-y-1">
            {corpora.map((c) => (
              <div key={c.id} className="flex items-center gap-1">
                <button
                  onClick={() => setActiveId(c.id)}
                  className={`flex-1 text-left px-2 py-1 rounded text-sm ${activeId === c.id ? "bg-teal-500/15 text-teal-300" : "text-slate-300 hover:bg-slate-800"}`}
                >
                  {c.name}
                </button>
                {corpora.length > 1 && (
                  <button onClick={() => deleteCorpus(c.id)} className="text-rose-400 text-xs px-1">×</button>
                )}
              </div>
            ))}
          </div>
          <hr className="border-slate-800" />
          <h3 className="text-xs font-semibold text-slate-300">Add new</h3>
          <input
            value={editorName}
            onChange={(e) => setEditorName(e.target.value)}
            placeholder="name"
            className="tool-input"
          />
          <textarea
            value={editorText}
            onChange={(e) => setEditorText(e.target.value)}
            placeholder="paste text…"
            rows={4}
            className="tool-input font-mono text-xs"
          />
          <button onClick={addCorpus} className="tool-btn w-full" disabled={!editorName.trim() || !editorText.trim()}>add corpus</button>
        </aside>

        <div className="space-y-4">
          <div className="tool-card space-y-3">
            <div className="flex flex-wrap gap-3 items-end">
              <label className="text-xs text-slate-400 flex-1">
                order (n-gram size) — <span className="text-slate-300 font-mono">{order}</span>
                <input
                  type="range"
                  min={1}
                  max={4}
                  value={order}
                  onChange={(e) => setOrder(Number(e.target.value))}
                  className="w-full accent-teal-400"
                />
              </label>
              <label className="text-xs text-slate-400 flex-1">
                length — <span className="text-slate-300 font-mono">{length}</span> tokens
                <input
                  type="range"
                  min={10}
                  max={300}
                  value={length}
                  onChange={(e) => setLength(Number(e.target.value))}
                  className="w-full accent-teal-400"
                />
              </label>
              <button onClick={doGenerate} className="tool-btn">generate</button>
            </div>
            <div className="text-xs text-slate-500 font-mono flex gap-4 flex-wrap">
              <span>tokens: {stats.tokens}</span>
              <span>prefixes: {stats.prefixes}</span>
              <span>transitions: {stats.totalTransitions}</span>
            </div>
          </div>

          <div className="tool-card min-h-[140px]">
            <h2 className="text-sm font-semibold text-slate-200 mb-2">Generated</h2>
            <p className="text-slate-200 leading-relaxed">
              {output || <span className="text-slate-500">click generate to sample from the chain.</span>}
            </p>
          </div>

          <div className="tool-card">
            <h2 className="text-sm font-semibold text-slate-200 mb-3">Top transitions (heatmap)</h2>
            <Heatmap model={model} />
          </div>

          {active && (
            <div className="tool-card">
              <h2 className="text-sm font-semibold text-slate-200 mb-2">Source corpus</h2>
              <p className="text-xs text-slate-400 leading-relaxed whitespace-pre-wrap max-h-48 overflow-auto font-mono">
                {active.text}
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
