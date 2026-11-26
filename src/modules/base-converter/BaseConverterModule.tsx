import React, { useEffect, useMemo, useState } from 'react';
import {
  convertBase,
  convertDecimalFractionToBinary,
} from '../../core/bases/convertBase';
import { ALL_RADICES, Radix } from '../../core/types';
import { SavedBookmark } from '../../storage/localStore';
import { BookmarkButton } from '../../components/BookmarkButton/BookmarkButton';
import { CopyButton } from '../../components/CopyButton/CopyButton';
import { ErrorBanner } from '../../components/ErrorBanner/ErrorBanner';
import { StepViewer } from '../../components/StepViewer/StepViewer';

interface BaseConverterModuleProps {
  onSaveBookmark?: (bookmark: Omit<SavedBookmark, 'id' | 'createdAt'>) => void;
  restoreBookmark?: SavedBookmark | null;
}

const BASE_LABELS: Record<Radix, string> = {
  2: '二进制 (Base 2)',
  8: '八进制 (Base 8)',
  10: '十进制 (Base 10)',
  16: '十六进制 (Base 16)',
};

const EXAMPLES: Array<{ label: string; value: string; base: Radix }> = [
  { label: 'DEC 10', value: '10', base: 10 },
  { label: 'DEC 255', value: '255', base: 10 },
  { label: 'HEX 2A', value: '2A', base: 16 },
  { label: 'BIN 11111111', value: '11111111', base: 2 },
  { label: 'DEC -42', value: '-42', base: 10 },
  { label: '64位最大无符号', value: '18446744073709551615', base: 10 },
];

export const BaseConverterModule: React.FC<BaseConverterModuleProps> = ({
  onSaveBookmark,
  restoreBookmark,
}) => {
  const [mode, setMode] = useState<'integer' | 'fraction'>('integer');
  const [input, setInput] = useState('255');
  const [fromBase, setFromBase] = useState<Radix>(10);
  const [padWidth, setPadWidth] = useState<number>(8);
  const [showProcess, setShowProcess] = useState(true);

  // Fraction mode state
  const [fractionInput, setFractionInput] = useState('0.375');
  const [fractionBitsLimit, setFractionBitsLimit] = useState(16);

  useEffect(() => {
    if (!restoreBookmark || restoreBookmark.module !== 'base-converter' || !restoreBookmark.payload) return;
    const p = restoreBookmark.payload;
    if (p.mode === 'integer' || p.mode === 'fraction') setMode(p.mode);
    if (typeof p.input === 'string') setInput(p.input);
    if (p.fromBase === 2 || p.fromBase === 8 || p.fromBase === 10 || p.fromBase === 16) setFromBase(p.fromBase);
    if (typeof p.padWidth === 'number') setPadWidth(p.padWidth);
    if (typeof p.fractionInput === 'string') setFractionInput(p.fractionInput);
  }, [restoreBookmark]);

  const result = useMemo(
    () => convertBase(input, fromBase, padWidth),
    [input, fromBase, padWidth]
  );

  const fractionResult = useMemo(
    () => convertDecimalFractionToBinary(fractionInput, fractionBitsLimit),
    [fractionInput, fractionBitsLimit]
  );

  const handleSwapBase = (nextBase: Radix) => {
    if (result.ok) {
      const map: Record<Radix, string> = {
        2: result.data.binary,
        8: result.data.octal,
        10: result.data.decimal,
        16: result.data.hex,
      };
      setInput(map[nextBase]);
    }
    setFromBase(nextBase);
  };

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">MODULE A｜BASE CONVERTER</div>
          <h1 className="module-title">进制转换器</h1>
          <p className="module-desc">
            支持二进制、八进制、十进制与十六进制无精度损失互转，并完整展示除 2 取余、按位权展开、3/4 位分组以及十进制小数乘 2 取整过程。
          </p>
        </div>
        <div className="chip-row">
          {onSaveBookmark && (
            <BookmarkButton
              module="base-converter"
              title={mode === 'integer' ? `进制转换：(${input})_${fromBase}` : `二进制小数：${fractionInput}`}
              summary={
                mode === 'integer'
                  ? `Base ${fromBase} 输入 ${input}（补零 ${padWidth} 位）`
                  : `十进制小数 ${fractionInput} 乘 2 取整`
              }
              payload={{ mode, input, fromBase, padWidth, fractionInput }}
              onSave={onSaveBookmark}
            />
          )}
          <div className="segmented" role="tablist" aria-label="转换模式">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'integer'}
            className={`segmented-btn ${mode === 'integer' ? 'active' : ''}`}
            onClick={() => setMode('integer')}
          >
            整数进制转换
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'fraction'}
            className={`segmented-btn ${mode === 'fraction' ? 'active' : ''}`}
            onClick={() => setMode('fraction')}
          >
            二进制小数（乘 2 取整）
          </button>
          </div>
        </div>
      </div>

      {mode === 'integer' ? (
        <>
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">输入与参数设置</h2>
              <div className="chip-row">
                <button type="button" className="btn btn-sm" onClick={() => setInput('')}>
                  清空
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setInput('255');
                    setFromBase(10);
                    setPadWidth(8);
                  }}
                >
                  恢复示例
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setShowProcess((v) => !v)}
                >
                  {showProcess ? '隐藏转换过程' : '查看转换过程'}
                </button>
              </div>
            </div>

            <div className="grid-3" style={{ marginBottom: 14 }}>
              <div className="field-group">
                <label htmlFor="base-input" className="field-label">数值输入（{BASE_LABELS[fromBase]}）</label>
                <input
                  id="base-input"
                  className="text-input"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="请输入对应进制的合法整数"
                />
              </div>

              <div className="field-group">
                <span className="field-label">输入进制（点击切换）</span>
                <div className="segmented" role="group" aria-label="选择输入进制">
                  {ALL_RADICES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`segmented-btn ${fromBase === r ? 'active' : ''}`}
                      onClick={() => setFromBase(r)}
                    >
                      {r} 进制
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="pad-width-select" className="field-label">二进制补零显示（仅影响显示）</label>
                <select
                  id="pad-width-select"
                  className="select-input"
                  value={padWidth}
                  onChange={(e) => setPadWidth(Number(e.target.value))}
                >
                  <option value={0}>不补零（最短位宽）</option>
                  <option value={8}>补零至 8 位</option>
                  <option value={16}>补零至 16 位</option>
                  <option value={32}>补零至 32 位</option>
                  <option value={64}>补零至 64 位</option>
                </select>
              </div>
            </div>

            <div className="chip-row" style={{ marginBottom: 8 }}>
              <span className="field-label">快速示例：</span>
              {EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setFromBase(ex.base);
                    setInput(ex.value);
                  }}
                >
                  {ex.label}
                </button>
              ))}
            </div>

            <div className="chip-row">
              <span className="field-label">将当前结果切换为输入进制：</span>
              {ALL_RADICES.filter((r) => r !== fromBase).map((r) => (
                <button
                  key={r}
                  type="button"
                  className="btn btn-sm"
                  disabled={!result.ok}
                  onClick={() => handleSwapBase(r)}
                >
                  交换到 {r} 进制
                </button>
              ))}
            </div>
          </section>

          {!result.ok ? (
            <ErrorBanner error={result.error} />
          ) : (
            <>
              <section className="grid-2">
                <div className="metric-box">
                  <div className="metric-label">
                    <span>二进制 Binary (Base 2 · 按 4 位分组)</span>
                    <CopyButton value={result.data.binaryPadded} />
                  </div>
                  <div className="metric-value" style={{ color: 'var(--accent-cyan)' }}>
                    {result.data.groupedBinary}
                  </div>
                  <div className="panel-subtitle">
                    有效位宽：{result.data.bitLength} 位（无符号幅值）
                  </div>
                </div>

                <div className="metric-box">
                  <div className="metric-label">
                    <span>十六进制 Hexadecimal (Base 16)</span>
                    <CopyButton value={result.data.hex} />
                  </div>
                  <div className="metric-value" style={{ color: 'var(--accent-purple)' }}>
                    {result.data.isNegative ? `-0x${result.data.hex.slice(1)}` : `0x${result.data.hex}`}
                  </div>
                  <div className="panel-subtitle">每 1 位十六进制严格对应 4 位二进制</div>
                </div>

                <div className="metric-box">
                  <div className="metric-label">
                    <span>十进制 Decimal (Base 10)</span>
                    <CopyButton value={result.data.decimal} />
                  </div>
                  <div className="metric-value">{result.data.decimal}</div>
                  <div className="panel-subtitle">数学整数值（不依赖固定机器位宽）</div>
                </div>

                <div className="metric-box">
                  <div className="metric-label">
                    <span>八进制 Octal (Base 8)</span>
                    <CopyButton value={result.data.octal} />
                  </div>
                  <div className="metric-value">
                    {result.data.isNegative ? `-0o${result.data.octal.slice(1)}` : `0o${result.data.octal}`}
                  </div>
                  <div className="panel-subtitle">每 1 位八进制严格对应 3 位二进制</div>
                </div>
              </section>

              {showProcess && (
                <div className="lab-split">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {/* Division by 2 table */}
                    <section className="panel">
                      <div className="panel-header">
                        <h3 className="panel-title">除 2 取余过程（十进制 → 二进制）</h3>
                        <span className="badge badge-cyan">余数自底向上逆序排列</span>
                      </div>
                      <div className="data-table-wrap">
                        <table className="data-table mono">
                          <thead>
                            <tr>
                              <th>步骤</th>
                              <th>被除数</th>
                              <th>÷ 2 商</th>
                              <th>余数 (Bit)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {result.data.divisionToBinary.slice(0, 32).map((row, idx) => (
                              <tr key={idx}>
                                <td>#{idx + 1}</td>
                                <td>{row.dividend}</td>
                                <td>{row.quotient}</td>
                                <td style={{ color: row.remainder === '1' ? 'var(--accent-cyan)' : 'var(--text-muted)', fontWeight: 700 }}>
                                  {row.remainder}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {result.data.divisionToBinary.length > 32 && (
                          <p className="panel-subtitle" style={{ marginTop: 8 }}>
                            共 {result.data.divisionToBinary.length} 步，表格仅展示前 32 步；最终位串已完整计算。
                          </p>
                        )}
                      </div>
                    </section>

                    {/* Weight terms */}
                    <section className="panel">
                      <div className="panel-header">
                        <h3 className="panel-title">按位权展开（{fromBase} 进制 → 十进制）</h3>
                        <span className="badge badge-info">Σ digit × {fromBase}^pos</span>
                      </div>
                      <div className="data-table-wrap">
                        <table className="data-table mono">
                          <thead>
                            <tr>
                              <th>位序 (pos)</th>
                              <th>数字</th>
                              <th>权值 ({fromBase}^pos)</th>
                              <th>贡献值</th>
                            </tr>
                          </thead>
                          <tbody>
                            {result.data.weightTerms.slice(0, 32).map((t) => (
                              <tr key={t.position}>
                                <td>{t.position}</td>
                                <td>{t.digit} ({t.digitValue})</td>
                                <td>{t.weight}</td>
                                <td style={{ color: t.digitValue > 0 ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
                                  {t.contribution}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <StepViewer title="转换步骤摘要" steps={result.data.steps} />

                    <section className="panel">
                      <h3 className="panel-title" style={{ marginBottom: 10 }}>二进制分组映射</h3>
                      <div style={{ marginBottom: 12 }}>
                        <div className="field-label" style={{ marginBottom: 6 }}>4 位一组 → 十六进制</div>
                        <div className="chip-row">
                          {result.data.hexGroups.map((g, i) => (
                            <div key={i} className="metric-box" style={{ padding: '6px 10px', textAlign: 'center' }}>
                              <span className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{g.bits}</span>
                              <span className="mono" style={{ fontWeight: 700, color: 'var(--accent-purple)' }}>{g.symbol}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="field-label" style={{ marginBottom: 6 }}>3 位一组 → 八进制</div>
                        <div className="chip-row">
                          {result.data.octalGroups.map((g, i) => (
                            <div key={i} className="metric-box" style={{ padding: '6px 10px', textAlign: 'center' }}>
                              <span className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{g.bits}</span>
                              <span className="mono" style={{ fontWeight: 700, color: 'var(--accent-cyan)' }}>{g.symbol}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      ) : (
        /* Binary Fraction Converter */
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">十进制小数转二进制（乘 2 取整法）</h2>
              <p className="panel-subtitle">使用精确有理数算法演示有限二进制小数与无限循环二进制小数的区别。</p>
            </div>
            <div className="chip-row">
              {['0.375', '0.5', '0.1', '-13.25', '0.2'].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setFractionInput(ex)}
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-2" style={{ marginBottom: 16 }}>
            <div className="field-group">
              <label htmlFor="frac-input" className="field-label">十进制小数</label>
              <input
                id="frac-input"
                className="text-input"
                value={fractionInput}
                onChange={(e) => setFractionInput(e.target.value)}
                placeholder="例如 0.375 或 0.1"
              />
            </div>
            <div className="field-group">
              <label htmlFor="frac-limit" className="field-label">最大展示小数位：{fractionBitsLimit} 位</label>
              <input
                id="frac-limit"
                type="range"
                min={8}
                max={32}
                value={fractionBitsLimit}
                onChange={(e) => setFractionBitsLimit(Number(e.target.value))}
              />
            </div>
          </div>

          {!fractionResult.ok ? (
            <ErrorBanner error={fractionResult.error} />
          ) : (
            <>
              <div className={`banner ${fractionResult.data.exact ? 'banner-success' : 'banner-warning'}`} style={{ marginBottom: 16 }}>
                <div className="banner-title">
                  二进制结果：<span className="mono">{fractionResult.data.combinedBinary}</span>
                  {' '}
                  {fractionResult.data.exact ? '（有限精确表示）' : fractionResult.data.repeating ? '（无限循环小数，已截断显示）' : '（超出当前展示位数，已截断）'}
                </div>
                <div className="banner-detail">
                  {fractionResult.data.exact
                    ? '小数部分的分母是 2 的幂，因此可以在二进制下有限精确表示。'
                    : '十进制小数分母含有非 2 素因子（如 5），在二进制下无法有限精确表示；这就是 IEEE 754 浮点数存储 0.1 会产生舍入误差的根本原因。'}
                </div>
              </div>

              {fractionResult.data.steps.length > 0 && (
                <div className="data-table-wrap">
                  <table className="data-table mono">
                    <thead>
                      <tr>
                        <th>步骤</th>
                        <th>当前小数</th>
                        <th>× 2 结果</th>
                        <th>取出整数位 (Bit)</th>
                        <th>剩余小数</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fractionResult.data.steps.map((st) => (
                        <tr key={st.step}>
                          <td>#{st.step}</td>
                          <td>{st.before}</td>
                          <td>{st.product}</td>
                          <td style={{ fontWeight: 700, color: st.integerBit === '1' ? 'var(--accent-cyan)' : 'var(--text-muted)' }}>
                            {st.integerBit}
                          </td>
                          <td>{st.remainder}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
};
