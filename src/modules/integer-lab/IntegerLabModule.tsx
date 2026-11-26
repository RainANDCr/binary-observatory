import React, { useEffect, useMemo, useState } from 'react';
import { ALL_BIT_WIDTHS, BitWidth, SignedEncoding } from '../../core/types';
import { encodeUnsigned } from '../../core/integers/encodeUnsigned';
import { encodeSignedFromDecimal } from '../../core/integers/encodeSigned';
import { decodeBitString } from '../../core/integers/decodeSigned';
import { parseIntegerStrict } from '../../core/bases/parseInteger';
import { getTwosComplementRange, getUnsignedRange } from '../../core/integers/ranges';
import { SavedBookmark } from '../../storage/localStore';
import { BitField } from '../../components/BitField/BitField';
import { BookmarkButton } from '../../components/BookmarkButton/BookmarkButton';
import { CopyButton } from '../../components/CopyButton/CopyButton';
import { ErrorBanner } from '../../components/ErrorBanner/ErrorBanner';
import { StepViewer } from '../../components/StepViewer/StepViewer';

interface IntegerLabModuleProps {
  onSaveBookmark?: (bookmark: Omit<SavedBookmark, 'id' | 'createdAt'>) => void;
  restoreBookmark?: SavedBookmark | null;
}

export const IntegerLabModule: React.FC<IntegerLabModuleProps> = ({
  onSaveBookmark,
  restoreBookmark,
}) => {
  const [width, setWidth] = useState<BitWidth>(8);
  const [inputMode, setInputMode] = useState<'decimal' | 'bits'>('decimal');
  const [decimalInput, setDecimalInput] = useState('-5');
  const [bitInput, setBitInput] = useState('11111011');
  const [allowWrap, setAllowWrap] = useState(false);
  const [selectedEncoding, setSelectedEncoding] = useState<SignedEncoding>('twos-complement');
  const [stepCount, setStepCount] = useState<number | null>(null);
  const [showUnsignedTable, setShowUnsignedTable] = useState(false);

  useEffect(() => {
    if (!restoreBookmark || restoreBookmark.module !== 'integer-lab' || !restoreBookmark.payload) return;
    const p = restoreBookmark.payload;
    if (p.width === 4 || p.width === 8 || p.width === 16 || p.width === 32 || p.width === 64) {
      setWidth(p.width);
    }
    if (p.inputMode === 'decimal' || p.inputMode === 'bits') setInputMode(p.inputMode);
    if (typeof p.decimalInput === 'string') setDecimalInput(p.decimalInput);
    if (typeof p.bitInput === 'string') setBitInput(p.bitInput);
    if (typeof p.allowWrap === 'boolean') setAllowWrap(p.allowWrap);
  }, [restoreBookmark]);

  const unsignedRange = useMemo(() => getUnsignedRange(width), [width]);
  const twosRange = useMemo(() => getTwosComplementRange(width), [width]);

  const parsedDec = useMemo(() => parseIntegerStrict(decimalInput, 10), [decimalInput]);
  const signedResult = useMemo(
    () => encodeSignedFromDecimal(decimalInput, width, allowWrap),
    [decimalInput, width, allowWrap]
  );
  const unsignedResult = useMemo(() => {
    if (!parsedDec.ok) return null;
    return encodeUnsigned(parsedDec.data.value, width, allowWrap);
  }, [parsedDec, width, allowWrap]);

  const decodedBitsResult = useMemo(
    () => decodeBitString(bitInput, width),
    [bitInput, width]
  );

  const handleWidthChange = (nextWidth: BitWidth) => {
    setWidth(nextWidth);
    // Keep bitInput adjusted cleanly if user is in bit mode
    const clean = bitInput.replace(/\s+/g, '');
    if (/^[01]+$/.test(clean)) {
      if (clean.length < nextWidth) {
        setBitInput(clean.padStart(nextWidth, '0'));
      } else if (clean.length > nextWidth) {
        setBitInput(clean.slice(clean.length - nextWidth));
      }
    }
    setStepCount(null);
  };

  const switchToBitMode = () => {
    if (signedResult.ok && signedResult.data.twosComplement.available) {
      setBitInput(signedResult.data.twosComplement.bits);
    } else {
      setBitInput('0'.repeat(width));
    }
    setInputMode('bits');
  };

  const switchToDecimalMode = () => {
    if (decodedBitsResult.ok) {
      setDecimalInput(decodedBitsResult.data.twosComplement.display);
    }
    setInputMode('decimal');
  };

  const toggleBitInDecimalOrBitMode = (strIndex: number, currentBits: string) => {
    const flipped =
      currentBits.slice(0, strIndex) +
      (currentBits[strIndex] === '0' ? '1' : '0') +
      currentBits.slice(strIndex + 1);
    setBitInput(flipped);
    setInputMode('bits');
  };

  const activeSignedView = useMemo(() => {
    if (!signedResult.ok) return null;
    if (selectedEncoding === 'sign-magnitude') return signedResult.data.signMagnitude;
    if (selectedEncoding === 'ones-complement') return signedResult.data.onesComplement;
    return signedResult.data.twosComplement;
  }, [signedResult, selectedEncoding]);

  const handleStepGenerate = () => {
    if (!activeSignedView) return;
    const total = activeSignedView.steps.length;
    setStepCount((prev) => {
      if (prev === null || prev >= total) return 1;
      return prev + 1;
    });
  };

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">MODULE B｜INTEGER LAB</div>
          <h1 className="module-title">整数编码实验室（无符号 / 原码 / 反码 / 补码）</h1>
          <p className="module-desc">
            在 4/8/16/32/64 位固定宽度下，对比同一整数的无符号表示与原码、反码、补码；支持点击任意位直接翻转并反向解码。
          </p>
        </div>

        <div className="chip-row">
          {onSaveBookmark && (
            <BookmarkButton
              module="integer-lab"
              title={`${width}位整数编码：${inputMode === 'decimal' ? decimalInput : bitInput}`}
              summary={`${width}-bit · ${inputMode === 'decimal' ? `十进制 ${decimalInput}` : `位串 ${bitInput}`}`}
              payload={{ width, inputMode, decimalInput, bitInput, allowWrap }}
              onSave={onSaveBookmark}
            />
          )}
          <div className="segmented" role="group" aria-label="选择位宽">
            {ALL_BIT_WIDTHS.map((w) => (
              <button
                key={w}
                type="button"
                className={`segmented-btn ${width === w ? 'active' : ''}`}
                onClick={() => handleWidthChange(w)}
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
          <div className="segmented" role="tablist" aria-label="输入模式切换">
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'decimal'}
              className={`segmented-btn ${inputMode === 'decimal' ? 'active' : ''}`}
              onClick={switchToDecimalMode}
            >
              模式 1：输入十进制
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'bits'}
              className={`segmented-btn ${inputMode === 'bits' ? 'active' : ''}`}
              onClick={switchToBitMode}
            >
              模式 2：直接编辑位串
            </button>
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={allowWrap}
              onChange={(e) => setAllowWrap(e.target.checked)}
            />
            <span>允许模 2^{width} 截断（演示定长绕回）</span>
          </label>
        </div>

        {inputMode === 'decimal' ? (
          <div className="grid-2" style={{ marginBottom: 14 }}>
            <div className="field-group">
              <label htmlFor="int-dec-input" className="field-label">有符号 / 无符号十进制整数（支持 -0）</label>
              <input
                id="int-dec-input"
                className="text-input"
                value={decimalInput}
                onChange={(e) => {
                  setDecimalInput(e.target.value);
                  setStepCount(null);
                }}
                placeholder="例如 -5、-0、-128、127"
              />
            </div>

            <div className="field-group">
              <span className="field-label">经典教学案例（点击即填）</span>
              <div className="chip-row">
                {[
                  { label: '+5', val: '5' },
                  { label: '-5', val: '-5' },
                  { label: '+0', val: '0' },
                  { label: '-0', val: '-0' },
                  { label: '-1', val: '-1' },
                  { label: `最小补码 (${twosRange.min.toString(10)})`, val: twosRange.min.toString(10) },
                  { label: `最大补码 (${twosRange.max.toString(10)})`, val: twosRange.max.toString(10) },
                ].map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setDecimalInput(ex.val);
                      setStepCount(null);
                    }}
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="field-group" style={{ marginBottom: 14 }}>
            <label htmlFor="int-bit-input" className="field-label">
              编辑 {width} 位二进制位串（或直接点击下方任意位格翻转 0/1）
            </label>
            <input
              id="int-bit-input"
              className="text-input"
              value={bitInput}
              onChange={(e) => setBitInput(e.target.value)}
              placeholder={`输入恰好 ${width} 位 0/1`}
            />
          </div>
        )}

        <div className="chip-row">
          <span className="badge badge-info">
            无符号范围：[{unsignedRange.min.toString(10)}, {unsignedRange.max.toString(10)}]
          </span>
          <span className="badge badge-cyan">
            补码范围：[{twosRange.min.toString(10)}, {twosRange.max.toString(10)}]
          </span>
          <span className="badge badge-purple">
            原码/反码范围：[{(twosRange.min + 1n).toString(10)}, {twosRange.max.toString(10)}]
          </span>
        </div>
      </section>

      {inputMode === 'decimal' ? (
        !signedResult.ok ? (
          <ErrorBanner error={signedResult.error} />
        ) : (
          <>
            {/* Three Signed Encodings Comparison */}
            <div className="lab-split">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[
                  signedResult.data.signMagnitude,
                  signedResult.data.onesComplement,
                  signedResult.data.twosComplement,
                ].map((view) => (
                  <section
                    key={view.encoding}
                    className="panel"
                    style={{
                      borderColor:
                        selectedEncoding === view.encoding
                          ? 'var(--accent-cyan)'
                          : undefined,
                    }}
                  >
                    <div className="panel-header">
                      <div>
                        <h3 className="panel-title">
                          {view.label}
                          <span className="badge badge-info">{view.englishLabel}</span>
                          {view.wrapped && <span className="badge badge-warning">已模 2^{width} 截断</span>}
                          {view.isNegativeZero && <span className="badge badge-warning">负零 (-0)</span>}
                        </h3>
                        <p className="panel-subtitle">
                          可表示范围：[{view.range.min.toString(10)}, {view.range.max.toString(10)}]
                        </p>
                      </div>
                      <div className="chip-row">
                        {view.available && <CopyButton value={view.bits} label="复制位串" />}
                        <button
                          type="button"
                          className={`btn btn-sm ${selectedEncoding === view.encoding ? 'btn-primary' : ''}`}
                          onClick={() => {
                            setSelectedEncoding(view.encoding);
                            setStepCount(null);
                          }}
                        >
                          查看步骤
                        </button>
                      </div>
                    </div>

                    {!view.available ? (
                      <div className="banner banner-warning">
                        <div className="banner-title">当前位宽下无法用{view.label}表示</div>
                        <div className="banner-detail">{view.reason}</div>
                      </div>
                    ) : (
                      <>
                        <BitField
                          bits={view.bits}
                          editable
                          showWeights={width <= 8}
                          getRole={(_, strIdx) => (strIdx === 0 ? 'sign' : 'default')}
                          onToggleBit={(idx) => toggleBitInDecimalOrBitMode(idx, view.bits)}
                        />
                        <div className="chip-row" style={{ marginTop: 10 }}>
                          <span className="badge badge-danger">符号位 Sign = {view.signBit}</span>
                          <span className="badge badge-cyan">HEX = 0x{view.hex}</span>
                          <span className="badge badge-success">解码十进制 = {view.decodedDecimal}</span>
                        </div>
                      </>
                    )}
                  </section>
                ))}

                {/* Unsigned view */}
                <section className="panel">
                  <div className="panel-header">
                    <div>
                      <h3 className="panel-title">
                        无符号整数 <span className="badge badge-info">Unsigned</span>
                      </h3>
                      <p className="panel-subtitle">
                        所有 {width} 位均为数值位（无符号位），权值为 2^{width - 1} 到 2^0。
                      </p>
                    </div>
                    {unsignedResult && unsignedResult.ok && (
                      <CopyButton value={unsignedResult.data.bits} label="复制位串" />
                    )}
                  </div>
                  {unsignedResult && !unsignedResult.ok ? (
                    <div className="banner banner-warning">
                      <div className="banner-title">{unsignedResult.error.message}</div>
                      {unsignedResult.error.detail && (
                        <div className="banner-detail">{unsignedResult.error.detail}</div>
                      )}
                    </div>
                  ) : unsignedResult && unsignedResult.ok ? (
                    <>
                      <BitField
                        bits={unsignedResult.data.bits}
                        editable
                        showWeights={width <= 8}
                        onToggleBit={(idx) =>
                          toggleBitInDecimalOrBitMode(idx, unsignedResult.data.bits)
                        }
                      />
                      <div className="chip-row" style={{ marginTop: 10, justifyContent: 'space-between' }}>
                        <div className="chip-row">
                          <span className="badge badge-cyan">HEX = 0x{unsignedResult.data.hex}</span>
                          <span className="badge badge-success">
                            无符号值 = {unsignedResult.data.unsignedValue.toString(10)}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setShowUnsignedTable((v) => !v)}
                        >
                          {showUnsignedTable ? '隐藏位权贡献明细' : '查看位权与贡献值明细'}
                        </button>
                      </div>

                      {showUnsignedTable && (
                        <div className="data-table-wrap" style={{ marginTop: 12 }}>
                          <table className="data-table mono">
                            <thead>
                              <tr>
                                <th>位序 (bit)</th>
                                <th>位值</th>
                                <th>权值 (2^k)</th>
                                <th>对最终数值贡献</th>
                              </tr>
                            </thead>
                            <tbody>
                              {unsignedResult.data.contributions
                                .filter((c) => width <= 16 || c.bit === '1')
                                .map((c) => (
                                  <tr key={c.bitIndex}>
                                    <td>bit {c.bitIndex}</td>
                                    <td style={{ fontWeight: 700, color: c.bit === '1' ? 'var(--accent-cyan)' : 'var(--text-muted)' }}>
                                      {c.bit}
                                    </td>
                                    <td>2^{c.bitIndex} = {c.weight.toString(10)}</td>
                                    <td style={{ color: c.bit === '1' ? 'var(--accent-emerald)' : 'var(--text-muted)' }}>
                                      {c.contribution.toString(10)}
                                    </td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                          {width > 16 && (
                            <p className="panel-subtitle" style={{ marginTop: 6 }}>
                              32/64 位模式下仅列出位值为 1 的有效贡献位，其余位贡献为 0。
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  ) : null}
                </section>
              </div>

              {/* Right column: Steps + Key concepts */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {activeSignedView && (
                  <div>
                    <div className="chip-row" style={{ marginBottom: 10 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={handleStepGenerate}
                      >
                        按步骤生成（{stepCount ?? activeSignedView.steps.length}/{activeSignedView.steps.length}）
                      </button>
                      {stepCount !== null && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setStepCount(null)}
                        >
                          显示全部步骤
                        </button>
                      )}
                    </div>
                    <StepViewer
                      title={`${activeSignedView.label} (${activeSignedView.englishLabel}) 编码步骤`}
                      steps={activeSignedView.steps}
                      visibleCount={stepCount ?? undefined}
                    />
                  </div>
                )}

                <section className="panel">
                  <h3 className="panel-title" style={{ marginBottom: 10 }}>核心原理要点</h3>
                  <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13 }}>
                    <li>正数在原码、反码、补码下的位串完全相同。</li>
                    <li>原码与反码存在 <code>+0</code> 和 <code>-0</code> 两种表示；补码只有唯一的零（全 0）。</li>
                    <li>补码最高位的位权是 <code>-2^(n-1)</code>，因此范围是 <code>[-2^(n-1), 2^(n-1)-1]</code>，正负不对称。</li>
                    <li>最小负数（如 8 位 <code>-128</code>）无法在同位宽原码/反码中表示，且在补码中取相反数会溢出。</li>
                  </ul>
                </section>
              </div>
            </div>
          </>
        )
      ) : (
        /* Direct Bit Editing Mode */
        !decodedBitsResult.ok ? (
          <ErrorBanner error={decodedBitsResult.error} />
        ) : (
          <div className="lab-split">
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h3 className="panel-title">直接编辑 {width} 位位串（点击位格翻转 0/1）</h3>
                  <p className="panel-subtitle">同一个位串在不同编码规则下会被解释为完全不同的十进制数。</p>
                </div>
                <CopyButton value={decodedBitsResult.data.bits} />
              </div>

              <BitField
                bits={decodedBitsResult.data.bits}
                editable
                showWeights={width <= 8}
                getRole={(_, strIdx) => (strIdx === 0 ? 'sign' : 'default')}
                onToggleBit={(idx) => toggleBitInDecimalOrBitMode(idx, decodedBitsResult.data.bits)}
              />

              <div className="grid-2" style={{ marginTop: 16 }}>
                <div className="metric-box">
                  <span className="metric-label">按无符号整数解释 (Unsigned)</span>
                  <span className="metric-value">{decodedBitsResult.data.unsignedValue.toString(10)}</span>
                </div>
                <div className="metric-box">
                  <span className="metric-label">按补码解释 (Two's Complement)</span>
                  <span className="metric-value" style={{ color: 'var(--accent-cyan)' }}>
                    {decodedBitsResult.data.twosComplement.display}
                  </span>
                </div>
                <div className="metric-box">
                  <span className="metric-label">按原码解释 (Sign-Magnitude)</span>
                  <span className="metric-value">
                    {decodedBitsResult.data.signMagnitude.display}
                    {decodedBitsResult.data.signMagnitude.isNegativeZero && ' (负零)'}
                  </span>
                </div>
                <div className="metric-box">
                  <span className="metric-label">按反码解释 (One's Complement)</span>
                  <span className="metric-value">
                    {decodedBitsResult.data.onesComplement.display}
                    {decodedBitsResult.data.onesComplement.isNegativeZero && ' (负零)'}
                  </span>
                </div>
              </div>
            </section>

            <StepViewer
              title="位串反向解码过程"
              steps={[
                ...decodedBitsResult.data.twosComplement.steps,
                ...decodedBitsResult.data.signMagnitude.steps,
                ...decodedBitsResult.data.onesComplement.steps,
              ]}
            />
          </div>
        )
      )}
    </>
  );
};
