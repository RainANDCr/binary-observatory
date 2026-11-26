import React, { useState } from 'react';
import { GLOSSARY_ENTRIES } from '../../data/glossary';
import { ModuleId } from '../../storage/localStore';

interface ReferenceModuleProps {
  bookmarkedTopics: string[];
  onToggleBookmark: (topicId: string) => void;
  onNavigate: (module: ModuleId) => void;
}

export const ReferenceModule: React.FC<ReferenceModuleProps> = ({
  bookmarkedTopics,
  onToggleBookmark,
  onNavigate,
}) => {
  const [search, setSearch] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);

  const filtered = GLOSSARY_ENTRIES.filter((entry) => {
    if (onlyBookmarked && !bookmarkedTopics.includes(entry.id)) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      entry.title.toLowerCase().includes(q) ||
      entry.english.toLowerCase().includes(q) ||
      entry.definition.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">MODULE G｜REFERENCE MANUAL</div>
          <h1 className="module-title">知识手册</h1>
          <p className="module-desc">
            涵盖进制、无符号数、原反补码、模运算、位运算、溢出与 IEEE 754 的核心定义、公式与常见误区，规则与各实验室算法严格一致。
          </p>
        </div>
        <button
          type="button"
          className={`btn btn-sm ${onlyBookmarked ? 'btn-primary' : ''}`}
          onClick={() => setOnlyBookmarked((v) => !v)}
        >
          {onlyBookmarked ? `仅看已标记 (${bookmarkedTopics.length})` : `筛选已标记 (${bookmarkedTopics.length})`}
        </button>
      </div>

      <section className="panel">
        <div className="field-group">
          <label htmlFor="ref-search" className="field-label">检索知识点（支持中英文术语）</label>
          <input
            id="ref-search"
            className="text-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="例如：补码、Overflow、Bias、Subnormal、roundTiesToEven..."
          />
        </div>
      </section>

      <div className="grid-2">
        {filtered.map((entry) => {
          const isMarked = bookmarkedTopics.includes(entry.id);
          return (
            <article key={entry.id} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="panel-header" style={{ marginBottom: 0 }}>
                <div>
                  <h2 className="panel-title">{entry.title}</h2>
                  <span className="panel-subtitle mono">{entry.english}</span>
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${isMarked ? 'btn-primary' : ''}`}
                  onClick={() => onToggleBookmark(entry.id)}
                >
                  {isMarked ? '★ 已标记' : '☆ 标记复习'}
                </button>
              </div>

              <p style={{ margin: 0, color: 'var(--text-primary)', fontSize: 13.5 }}>
                {entry.definition}
              </p>

              <div>
                <div className="field-label" style={{ marginBottom: 4 }}>关键规则与公式</div>
                <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', fontSize: 13 }}>
                  {entry.rules.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              <div className="step-code">{entry.example}</div>

              <div>
                <div className="field-label" style={{ color: 'var(--accent-amber)', marginBottom: 4 }}>
                  常见误区
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', fontSize: 12.5 }}>
                  {entry.pitfalls.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>

              <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onNavigate(entry.relatedModule)}
                >
                  {entry.relatedModuleLabel} →
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
};
