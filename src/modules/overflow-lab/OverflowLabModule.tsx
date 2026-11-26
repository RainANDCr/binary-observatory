import React, { useEffect, useMemo, useState } from 'react';
import { ALL_BIT_WIDTHS, BitWidth } from '../../core/types';
import { parseIntegerStrict } from '../../core/bases/parseInteger';
import {
  ArithmeticMode,
  ArithmeticOp,
  computeFixedArithmetic,
} from '../../core/overflow/detectOverflow';
import { getTwosComplementRange, getUnsignedRange } from '../../core/integers/ranges';
import { SavedBookmark } from '../../storage/localStore';
import { BitField } from '../../components/BitField/BitField';
import { BookmarkButton } from '../../components/BookmarkButton/BookmarkButton';
import { CopyButton } from '../../components/CopyButton/CopyButton';
import { ErrorBanner } from '../../components/ErrorBanner/ErrorBanner';
import { StepViewer } from '../../components/StepViewer/StepViewer';

interface OverflowLabModuleProps {
  onSaveBookmark?: (bookmark: Omit<SavedBookmark, 'id' | 'createdAt'>) => void;
  restoreBookmark?: SavedBookmark | null;
}

export const OverflowLabModule: React.FC<OverflowLabModuleProps> = ({
  onSaveBookmark,
  restoreBookmark,
}) => {
  const [width, setWidth] = useState<BitWidth>(8);
  const [mode, setMode] = useState<ArithmeticMode>('signed');
  const [op, setOp] = useState<ArithmeticOp>('ADD');
  const [inputA, setInputA] = useState('127');
  const [inputB, setInputB] = useState('1');

  useEffect(() => {
    if (!restoreBookmark || restoreBookmark.module !== 'overflow-lab' || !restoreBookmark.payload) return;
    const p = restoreBookmark.payload;
    if (p.width === 4 || p.width === 8 || p.width === 16 || p.width === 32 || p.width === 64) {
      setWidth(p.width);
    }
    if (p.mode === 'signed' || p.mode === 'unsigned') setMode(p.mode);
    if (p.op === 'ADD' || p.op === 'SUB') setOp(p.op);
    if (typeof p.inputA === 'string') setInputA(p.inputA);
    if (typeof p.inputB === 'string') setInputB(p.inputB);
  }, [restoreBookmark]);

  const range = useMemo(
    () => (mode === 'unsigned' ? getUnsignedRange(width) : getTwosComplementRange(width)),
    [mode, width]
  );

  const result = useMemo(() => {
    const parsedA = parseIntegerStrict(inputA, 10);
    if (!parsedA.ok) return parsedA;
    const parsedB = parseIntegerStrict(inputB, 10);
    if (!parsedB.ok) return parsedB;
    return computeFixedArithmetic(parsedA.data.value, parsedB.data.value, op, mode, width);
  }, [inputA, inputB, op, mode, width]);

  const applyPreset = (
    w: BitWidth,
    m: ArithmeticMode,
    o: ArithmeticOp,
    a: string,
    b: string
  ) => {
    setWidth(w);
    setMode(m);
    setOp(o);
    setInputA(a);
    setInputB(b);
  };

  // Compute normalized 0..100 position on the number-line ruler
  const rulerPositions = useMemo(() => {
    if (!result.ok) return null;
    const min = result.data.range.min;
    const max = result.data.range.max;
    const span = max - min;
    if (span <= 0n) return null;

    const toPct = (v: bigint): number => {
      // Scale via BigInt to stay accurate even for 64-bit!
      const scaled = ((v - min) * 1000n) / span;
      return Number(scaled) / 10;
    };

    const pctA = toPct(result.data.operandA);
    const pctExactRaw = toPct(result.data.exactMathResult);
    const pctExactClamped = Math.max(-8, Math.min(108, pctExactRaw));
    const pctFixed = toPct(result.data.interpretedResult);

    return { pctA, pctExactRaw, pctExactClamped, pctFixed };
  }, [result]);

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">MODULE D｜OVERFLOW LAB</div>
          <h1 className="module-title">溢出实验室</h1>
          <p className="module-desc">
            观察定长整数加减法与数学整数运算的差异，直观区分最高位进位（Carry Out）与有符号补码溢出（Signed Overflow）。
          </p>
        </div>

        <div className="chip-row">
          {onSaveBookmark && (
            <BookmarkButton
              module="overflow-lab"
              title={`${width}位${mode === 'signed' ? '补码' : '无符号'}：${inputA} ${op === 'ADD' ? '+' : '-'} ${inputB}`}
              summary={`${width}-bit ${mode} · ${inputA} ${op === 'ADD' ? '+' : '-'} ${inputB}`}
              payload={{ width, mode, op, inputA, inputB }}
              onSave={onSaveBookmark}
            />
          )}
          <div className="segmented" role="group" aria-label="选择位宽">
            {ALL_BIT_WIDTHS.map((w) => (
              <button
                key={w}
                type="button"
                className={`segmented-btn ${width === w ? 'active' : ''}`}
                onClick={() => setWidth(w)}
              >
                {w}-bit
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Controls */}
      <section className="panel">
        <div className="panel-header">
          <div className="chip-row">
            <div className="segmented" role="group" aria-label="数值模式">
              <button
                type="button"
                className={`segmented-btn ${mode === 'signed' ? 'active' : ''}`}
                onClick={() => setMode('signed')}
              >
                有符号补码 (Signed)
              </button>
              <button
                type="button"
                className={`segmented-btn ${mode === 'unsigned' ? 'active' : ''}`}
                onClick={() => setMode('unsigned')}
              >
                无符号 (Unsigned)
              </button>
            </div>

            <div className="segmented" role="group" aria-label="运算符">
              <button
                type="button"
                className={`segmented-btn ${op === 'ADD' ? 'active' : ''}`}
                onClick={() => setOp('ADD')}
              >
                加法 (+)
              </button>
              <button
                type="button"
                className={`segmented-btn ${op === 'SUB' ? 'active' : ''}`}
                onClick={() => setOp('SUB')}
              >
                减法 (-)
              </button>
            </div>
          </div>

          <span className="badge badge-info">
            合法输入范围：[{range.min.toString(10)}, {range.max.toString(10)}]
          </span>
        </div>

        <div className="grid-2" style={{ marginBottom: 14 }}>
          <div className="field-group">
            <label htmlFor="ov-a" className="field-label">操作数 A</label>
            <input
              id="ov-a"
              className="text-input"
              value={inputA}
              onChange={(e) => setInputA(e.target.value)}
            />
          </div>
          <div className="field-group">
            <label htmlFor="ov-b" className="field-label">操作数 B</label>
            <input
              id="ov-b"
              className="text-input"
              value={inputB}
              onChange={(e) => setInputB(e.target.value)}
            />
          </div>
        </div>

        <div className="chip-row">
          <span className="field-label">经典边界用例：</span>
          <button type="button" className="btn btn-sm" onClick={() => applyPreset(8, 'unsigned', 'ADD', '255', '1')}>
            8位无符号 255 + 1
          </button>
          <button type="button" className="btn btn-sm" onClick={() => applyPreset(8, 'signed', 'ADD', '127', '1')}>
            8位补码 127 + 1
          </button>
          <button type="button" className="btn btn-sm" onClick={() => applyPreset(8, 'signed', 'SUB', '-128', '1')}>
            8位补码 -128 - 1
          </button>
          <button type="button" className="btn btn-sm" onClick={() => applyPreset(8, 'signed', 'ADD', '10', '-3')}>
            8位补码 10 + (-3)（有进位无溢出）
          </button>
          <button type="button" className="btn btn-sm" onClick={() => applyPreset(8, 'signed', 'ADD', '-50', '-50')}>
            8位补码 -50 + (-50)
          </button>
        </div>
      </section>

      {!result.ok ? (
        <ErrorBanner error={result.error} />
      ) : (
        <div className="lab-split">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Status Banner */}
            <div className={`banner ${result.data.overflow ? 'banner-danger' : 'banner-success'}`}>
              <div className="banner-title">
                {result.data.overflow
                  ? `发生${mode === 'unsigned' ? '无符号' : '有符号补码'}溢出（Overflow）！结果已绕回`
                  : `未发生${mode === 'unsigned' ? '无符号' : '有符号补码'}溢出，定长结果与数学结果一致`}
              </div>
              <div className="banner-detail">
                数学精确结果：{result.data.exactMathResult.toString(10)} ｜ {width} 位固定宽度解释结果：
                {result.data.interpretedResult.toString(10)}
              </div>
            </div>

            {/* Key Metrics */}
            <section className="grid-4">
              <div className="metric-box">
                <span className="metric-label">数学精确结果</span>
                <span className="metric-value">{result.data.exactMathResult.toString(10)}</span>
              </div>
              <div className="metric-box">
                <span className="metric-label">定长解释结果</span>
                <span
                  className="metric-value"
                  style={{ color: result.data.overflow ? 'var(--accent-rose)' : 'var(--accent-emerald)' }}
                >
                  {result.data.interpretedResult.toString(10)}
                </span>
              </div>
              <div className="metric-box">
                <span className="metric-label">最高位进位 (C_n)</span>
                <span className="metric-value" style={{ color: result.data.carryOut ? 'var(--accent-amber)' : 'var(--text-secondary)' }}>
                  {result.data.carryOut ? '1 (有进位)' : '0 (无进位)'}
                </span>
              </div>
              <div className="metric-box">
                <span className="metric-label">有符号溢出 (C_{'{n-1}'}⊕C_n)</span>
                <span className="metric-value" style={{ color: result.data.signedOverflow ? 'var(--accent-rose)' : 'var(--accent-emerald)' }}>
                  {result.data.signedOverflow ? '1 (溢出)' : '0 (正常)'}
                </span>
              </div>
            </section>

            {/* Range Ruler SVG */}
            {rulerPositions && (
              <section className="panel">
                <div className="panel-header">
                  <h3 className="panel-title">可表示范围尺与绕回可视化</h3>
                  <span className="badge badge-cyan">
                    [{result.data.range.min.toString(10)}, {result.data.range.max.toString(10)}]
                  </span>
                </div>
                <svg viewBox="0 0 600 120" width="100%" height="120" role="img" aria-label="定长整数可表示范围尺">
                  {/* Valid range track */}
                  <rect x="60" y="54" width="480" height="12" rx="6" fill="var(--bg-input)" stroke="var(--border-strong)" />
                  <rect x="60" y="54" width="480" height="12" rx="6" fill="var(--accent-blue-soft)" />

                  {/* Out-of-bounds zones */}
                  <line x1="20" y1="60" x2="60" y2="60" stroke="var(--accent-rose)" strokeDasharray="4 4" strokeWidth="2" />
                  <line x1="540" y1="60" x2="580" y2="60" stroke="var(--accent-rose)" strokeDasharray="4 4" strokeWidth="2" />

                  {/* Min / Max ticks */}
                  <text x="60" y="92" fill="var(--text-muted)" fontSize="11" fontFamily="monospace" textAnchor="middle">
                    min: {result.data.range.min.toString(10)}
                  </text>
                  <text x="540" y="92" fill="var(--text-muted)" fontSize="11" fontFamily="monospace" textAnchor="middle">
                    max: {result.data.range.max.toString(10)}
                  </text>

                  {/* Fixed-width result marker */}
                  <circle
                    cx={60 + (rulerPositions.pctFixed / 100) * 480}
                    cy="60"
                    r="8"
                    fill={result.data.overflow ? 'var(--accent-rose)' : 'var(--accent-emerald)'}
                  />
                  <text
                    x={60 + (rulerPositions.pctFixed / 100) * 480}
                    y="110"
                    fill={result.data.overflow ? 'var(--accent-rose)' : 'var(--accent-emerald)'}
                    fontSize="11"
                    fontWeight="bold"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    定长结果: {result.data.interpretedResult.toString(10)}
                  </text>

                  {/* Exact mathematical result marker */}
                  <circle
                    cx={60 + (rulerPositions.pctExactClamped / 100) * 480}
                    cy="34"
                    r="6"
                    fill="var(--accent-cyan)"
                  />
                  <text
                    x={60 + (rulerPositions.pctExactClamped / 100) * 480}
                    y="20"
                    fill="var(--accent-cyan)"
                    fontSize="11"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    数学精确值: {result.data.exactMathResult.toString(10)}
                    {result.data.overflow ? ' (越界)' : ''}
                  </text>

                  {/* Wrap-around dashed connector if overflow */}
                  {result.data.overflow && (
                    <path
                      d={`M ${60 + (rulerPositions.pctExactClamped / 100) * 480} 34 Q 300 45 ${60 + (rulerPositions.pctFixed / 100) * 480} 54`}
                      fill="none"
                      stroke="var(--accent-amber)"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                  )}
                </svg>
              </section>
            )}

            {/* Bit-level Adder View */}
            <section className="panel">
              <div className="panel-header">
                <h3 className="panel-title">定长二进制运算位视图</h3>
                <CopyButton value={result.data.fixedBits} label="复制结果位串" />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <div className="field-label" style={{ marginBottom: 4 }}>
                    逐位进位行 Carry Out（重点观察 C_{width} = {result.data.carryOut ? 1 : 0} 与进入符号位进位 C_{width - 1} = {result.data.carryIntoSign ? 1 : 0}）
                  </div>
                  <div className="bitfield-scroll">
                    <div className="bitfield-row">
                      <div className="bit-nibble" style={{ borderColor: 'var(--accent-amber)' }}>
                        <div className="bit-cell-wrap">
                          <span className="bit-index">C_{width}</span>
                          <span
                            className={`bit-cell ${width >= 32 ? 'compact' : ''} ${result.data.carryOut ? 'role-shifted-out' : ''}`}
                            title="最高位向外进位 C_n"
                          >
                            {result.data.carryOut ? '1' : '0'}
                          </span>
                        </div>
                        <div className="bit-cell-wrap">
                          <span className="bit-index">C_{width - 1}</span>
                          <span
                            className={`bit-cell ${width >= 32 ? 'compact' : ''} ${result.data.carryIntoSign ? 'role-exponent' : ''}`}
                            title="进入符号位进位 C_{n-1}"
                          >
                            {result.data.carryIntoSign ? '1' : '0'}
                          </span>
                        </div>
                      </div>
                      <BitField
                        bits={result.data.rippleBits.map((r) => r.carryIn).join('')}
                        showIndex
                        getRole={(_, idx) => (idx === 0 ? 'exponent' : 'default')}
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <div className="field-label" style={{ marginBottom: 4 }}>
                    A = {result.data.operandA.toString(10)}
                  </div>
                  <BitField
                    bits={result.data.bitsA}
                    getRole={(_, idx) => (mode === 'signed' && idx === 0 ? 'sign' : 'default')}
                  />
                </div>
                <div>
                  <div className="field-label" style={{ marginBottom: 4 }}>
                    {op === 'ADD'
                      ? `B = ${result.data.operandB.toString(10)}`
                      : `~B（减法按 A + ~B + 1 执行，原 B = ${result.data.operandB.toString(10)}）`}
                  </div>
                  <BitField
                    bits={result.data.effectiveAddendB}
                    getRole={(_, idx) => (mode === 'signed' && idx === 0 ? 'sign' : 'default')}
                  />
                </div>
                <div style={{ borderTop: '1px dashed var(--border-strong)', paddingTop: 10 }}>
                  <div className="field-label" style={{ marginBottom: 4, color: result.data.overflow ? 'var(--accent-rose)' : 'var(--accent-emerald)' }}>
                    固定 {width} 位结果（HEX: 0x{result.data.fixedHex}）
                  </div>
                  <BitField
                    bits={result.data.fixedBits}
                    getRole={(_, idx) => (mode === 'signed' && idx === 0 ? 'sign' : 'default')}
                  />
                </div>
              </div>
            </section>
          </div>

          <StepViewer title="溢出判定与硬件进位解析" steps={result.data.steps} />
        </div>
      )}
    </>
  );
};
