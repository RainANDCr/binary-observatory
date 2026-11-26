import React, { useEffect, useMemo, useState } from 'react';
import { FloatPrecision } from '../../core/types';
import { FLOAT_SPECS } from '../../core/ieee754/classifyFloat';
import { decodeFloatBits } from '../../core/ieee754/decodeFloat';
import {
  encodeFloatFromDecimalInput,
  encodeFloatFromHexInput,
} from '../../core/ieee754/encodeFloat';
import { SavedBookmark } from '../../storage/localStore';
import { BitField } from '../../components/BitField/BitField';
import { BookmarkButton } from '../../components/BookmarkButton/BookmarkButton';
import { CopyButton } from '../../components/CopyButton/CopyButton';
import { ErrorBanner } from '../../components/ErrorBanner/ErrorBanner';
import { StepViewer } from '../../components/StepViewer/StepViewer';

interface Ieee754LabModuleProps {
  onSaveBookmark?: (bookmark: Omit<SavedBookmark, 'id' | 'createdAt'>) => void;
  restoreBookmark?: SavedBookmark | null;
}

export const Ieee754LabModule: React.FC<Ieee754LabModuleProps> = ({
  onSaveBookmark,
  restoreBookmark,
}) => {
  const [precision, setPrecision] = useState<FloatPrecision>('binary32');
  const [inputMode, setInputMode] = useState<'decimal' | 'hex' | 'bits'>('decimal');
  const [decimalInput, setDecimalInput] = useState('0.1');
  const [hexInput, setHexInput] = useState('3DCCCCCD');
  const [manualBits, setManualBits] = useState('00111101110011001100110011001101');
  const [inspectedBit, setInspectedBit] = useState<number | null>(null);

  useEffect(() => {
    if (!restoreBookmark || restoreBookmark.module !== 'ieee754-lab' || !restoreBookmark.payload) return;
    const p = restoreBookmark.payload;
    if (p.precision === 'binary32' || p.precision === 'binary64') setPrecision(p.precision);
    if (p.inputMode === 'decimal' || p.inputMode === 'hex' || p.inputMode === 'bits') {
      setInputMode(p.inputMode);
    }
    if (typeof p.decimalInput === 'string') setDecimalInput(p.decimalInput);
    if (typeof p.hexInput === 'string') setHexInput(p.hexInput);
    if (typeof p.manualBits === 'string') setManualBits(p.manualBits);
    setInspectedBit(null);
  }, [restoreBookmark]);

  const spec = FLOAT_SPECS[precision];

  const result = useMemo(() => {
    if (inputMode === 'decimal') {
      return encodeFloatFromDecimalInput(decimalInput, precision);
    }
    if (inputMode === 'hex') {
      return encodeFloatFromHexInput(hexInput, precision);
    }
    return decodeFloatBits(manualBits, precision);
  }, [inputMode, decimalInput, hexInput, manualBits, precision]);

  const handlePrecisionChange = (next: FloatPrecision) => {
    setPrecision(next);
    setInspectedBit(null);
    if (inputMode !== 'decimal') {
      // Re-encode from current decimalInput for clean switch
      setInputMode('decimal');
    }
  };

  const handleToggleBit = (strIdx: number) => {
    if (!result.ok) return;
    const cur = result.data.bits;
    const nextBits =
      cur.slice(0, strIdx) + (cur[strIdx] === '0' ? '1' : '0') + cur.slice(strIdx + 1);
    setManualBits(nextBits);
    setInputMode('bits');
    setInspectedBit(spec.totalBits - 1 - strIdx);
  };

  const applyDecimalPreset = (val: string) => {
    setDecimalInput(val);
    setInputMode('decimal');
    setInspectedBit(null);
  };

  const applyHexPreset = (hex: string) => {
    setHexInput(hex);
    setInputMode('hex');
    setInspectedBit(null);
  };

  const inspectedBitExplanation = useMemo(() => {
    if (inspectedBit === null || !result.ok) return null;
    const strIdx = spec.totalBits - 1 - inspectedBit;
    const bitVal = result.data.bits[strIdx];
    if (strIdx === 0) {
      return `bit ${inspectedBit}（Sign 符号位）= ${bitVal}：决定符号 (-1)^${bitVal} = ${bitVal === '1' ? '-1' : '+1'}。`;
    }
    if (strIdx <= spec.exponentBits) {
      const expBitPos = spec.exponentBits - strIdx;
      return `bit ${inspectedBit}（Exponent 阶码位 e_${expBitPos}）= ${bitVal}：对无符号阶码 E 贡献 ${bitVal === '1' ? 1 << expBitPos : 0}（权值 2^${expBitPos}）。`;
    }
    const fracPos = strIdx - spec.exponentBits; // 1..23 or 1..52
    return `bit ${inspectedBit}（Fraction 尾数第 ${fracPos} 位）= ${bitVal}：对应二进制小数权值 2^(-${fracPos}) = ${Math.pow(2, -fracPos)}。`;
  }, [inspectedBit, result, spec]);

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">MODULE E｜IEEE 754 LAB</div>
          <h1 className="module-title">IEEE 754 浮点数实验室</h1>
          <p className="module-desc">
            使用 DataView 提取真实 binary32 / binary64 位模式（遵循 roundTiesToEven 舍入），拆分 Sign、Exponent、Fraction 字段，并用精确大整数有理数重建内部存储值。
          </p>
        </div>

        <div className="chip-row">
          {onSaveBookmark && (
            <BookmarkButton
              module="ieee754-lab"
              title={`IEEE 754 ${precision}：${inputMode === 'decimal' ? decimalInput : inputMode === 'hex' ? `0x${hexInput}` : '自定义位串'}`}
              summary={`${precision} · ${result.ok ? `0x${result.data.hex} (${result.data.category})` : inputMode}`}
              payload={{ precision, inputMode, decimalInput, hexInput, manualBits }}
              onSave={onSaveBookmark}
            />
          )}
          <div className="segmented" role="group" aria-label="选择浮点精度">
            <button
              type="button"
              className={`segmented-btn ${precision === 'binary32' ? 'active' : ''}`}
              onClick={() => handlePrecisionChange('binary32')}
            >
              binary32 (单精度 32位)
            </button>
            <button
              type="button"
              className={`segmented-btn ${precision === 'binary64' ? 'active' : ''}`}
              onClick={() => handlePrecisionChange('binary64')}
            >
              binary64 (双精度 64位)
            </button>
          </div>
        </div>
      </div>

      {/* Input Controls */}
      <section className="panel">
        <div className="panel-header">
          <div className="segmented" role="tablist" aria-label="浮点输入方式">
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'decimal'}
              className={`segmented-btn ${inputMode === 'decimal' ? 'active' : ''}`}
              onClick={() => setInputMode('decimal')}
            >
              十进制输入
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'hex'}
              className={`segmented-btn ${inputMode === 'hex' ? 'active' : ''}`}
              onClick={() => {
                if (result.ok) setHexInput(result.data.hex);
                setInputMode('hex');
              }}
            >
              十六进制位模式
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'bits'}
              className={`segmented-btn ${inputMode === 'bits' ? 'active' : ''}`}
              onClick={() => {
                if (result.ok) setManualBits(result.data.bits);
                setInputMode('bits');
              }}
            >
              位串直接编辑
            </button>
          </div>

          <span className="badge badge-purple">
            布局：1 Sign + {spec.exponentBits} Exponent (Bias {spec.bias}) + {spec.fractionBits} Fraction
          </span>
        </div>

        <div style={{ marginBottom: 14 }}>
          {inputMode === 'decimal' && (
            <div className="field-group">
              <label htmlFor="f-dec" className="field-label">
                十进制浮点数（支持 -0、Infinity、-Infinity、NaN、科学计数法）
              </label>
              <input
                id="f-dec"
                className="text-input"
                value={decimalInput}
                onChange={(e) => setDecimalInput(e.target.value)}
                placeholder="例如 0.1、-13.25、-0、Infinity"
              />
            </div>
          )}
          {inputMode === 'hex' && (
            <div className="field-group">
              <label htmlFor="f-hex" className="field-label">
                {spec.totalBits / 4} 位十六进制位模式（例如 {precision === 'binary32' ? '3DCCCCCD' : '3FB999999999999A'}）
              </label>
              <input
                id="f-hex"
                className="text-input"
                value={hexInput}
                onChange={(e) => setHexInput(e.target.value)}
              />
            </div>
          )}
          {inputMode === 'bits' && (
            <div className="field-group">
              <label htmlFor="f-bits" className="field-label">
                {spec.totalBits} 位二进制位串（也可直接点击下方彩色位格翻转）
              </label>
              <input
                id="f-bits"
                className="text-input"
                value={manualBits}
                onChange={(e) => setManualBits(e.target.value)}
              />
            </div>
          )}
        </div>

        <div className="chip-row">
          <span className="field-label">精度与特殊值示例：</span>
          {['0.5', '0.375', '0.1', '-13.25', '0', '-0', 'Infinity', '-Infinity', 'NaN'].map((ex) => (
            <button
              key={ex}
              type="button"
              className="btn btn-sm"
              onClick={() => applyDecimalPreset(ex)}
            >
              {ex}
            </button>
          ))}
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              applyHexPreset(precision === 'binary32' ? '00000001' : '0000000000000001')
            }
          >
            最小非正规数
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              applyHexPreset(precision === 'binary32' ? '7F7FFFFF' : '7FEFFFFFFFFFFFFF')
            }
          >
            最大有限值
          </button>
        </div>
      </section>

      {!result.ok ? (
        <ErrorBanner error={result.error} />
      ) : (
        <div className="lab-split">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Interactive Color-Coded Bit Fields */}
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2 className="panel-title">
                    {precision} 位级字段拆解（点击任意位翻转并重新解码）
                  </h2>
                  <div className="chip-row" style={{ marginTop: 6 }}>
                    <span className="badge badge-danger">Sign 符号位 (1位)</span>
                    <span className="badge badge-purple">Exponent 阶码 ({spec.exponentBits}位)</span>
                    <span className="badge badge-cyan">Fraction 尾数 ({spec.fractionBits}位)</span>
                  </div>
                </div>
                <div className="chip-row">
                  <CopyButton value={result.data.hex} label={`复制 0x${result.data.hex}`} />
                  <CopyButton value={result.data.bits} label="复制位串" />
                </div>
              </div>

              <BitField
                bits={result.data.bits}
                editable
                compact={precision === 'binary64'}
                highlightedBitIndex={inspectedBit}
                getRole={(_, strIdx) => {
                  if (strIdx === 0) return 'sign';
                  if (strIdx <= spec.exponentBits) return 'exponent';
                  return 'fraction';
                }}
                onToggleBit={handleToggleBit}
              />

              {inspectedBitExplanation && (
                <div className="banner banner-info" style={{ marginTop: 12 }}>
                  <div className="banner-title">已翻转/选中位说明</div>
                  <div className="banner-detail mono">{inspectedBitExplanation}</div>
                </div>
              )}

              <div className="grid-3" style={{ marginTop: 14 }}>
                <div className="metric-box">
                  <span className="metric-label">Sign 符号位</span>
                  <span className="metric-value" style={{ color: 'var(--bit-sign)' }}>
                    {result.data.signBit} ({result.data.signBit === '1' ? '负' : '正'})
                  </span>
                </div>
                <div className="metric-box">
                  <span className="metric-label">Exponent 阶码 (无偏移 E / 有效 e)</span>
                  <div
                    className="metric-value"
                    style={{
                      color: 'var(--bit-exp)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '4px 10px',
                      fontSize: 14,
                    }}
                  >
                    <span style={{ whiteSpace: 'nowrap' }}>E = {result.data.rawExponent}</span>
                    <span style={{ whiteSpace: 'nowrap' }}>
                      e = {result.data.effectiveExponent ?? '特殊'}
                    </span>
                  </div>
                  <span className="panel-subtitle mono">{result.data.exponentBits}</span>
                </div>
                <div className="metric-box">
                  <span className="metric-label">数值分类 (Category)</span>
                  <span className="metric-value" style={{ color: 'var(--accent-cyan)', fontSize: 14 }}>
                    {result.data.categoryLabel}
                  </span>
                  <span className="panel-subtitle">
                    隐含位：{result.data.implicitBit ?? '无'} ｜ HEX: 0x{result.data.hex}
                  </span>
                </div>
              </div>
            </section>

            {/* Exact Stored Value vs Input */}
            <section className="panel">
              <div className="panel-header">
                <h3 className="panel-title">内部精确存储值重建</h3>
                <span className="badge badge-info">舍入规则：roundTiesToEven</span>
              </div>

              <div className="metric-box" style={{ marginBottom: 12 }}>
                <span className="metric-label">有效数二进制表示 (Significand)</span>
                <span className="metric-value" style={{ fontSize: 13 }}>
                  {result.data.significandBinary}
                </span>
              </div>

              <div className="metric-box" style={{ marginBottom: 12 }}>
                <span className="metric-label">重建公式</span>
                <span className="metric-value" style={{ fontSize: 13, color: 'var(--accent-purple)' }}>
                  {result.data.reconstructionFormula}
                </span>
              </div>

              <div className="metric-box">
                <div className="metric-label">
                  <span>精确存储的十进制数学值（非格式化近似文本）</span>
                  <CopyButton value={result.data.exactDecimal} label="复制精确值" />
                </div>
                <span className="metric-value" style={{ fontSize: 13.5, color: 'var(--accent-emerald)' }}>
                  {result.data.exactDecimal}
                </span>
                <span className="panel-subtitle">
                  JavaScript 常规格式化显示：{result.data.displayValue}
                </span>
              </div>

              {inputMode === 'decimal' && decimalInput.trim() === '0.1' && (
                <div className="banner banner-warning" style={{ marginTop: 12 }}>
                  <div className="banner-title">为什么 0.1 存储后略大于 0.1？</div>
                  <div className="banner-detail">
                    十进制 0.1 在二进制下是无限循环小数 0.0001100110011...₂。按 IEEE 754 的 roundTiesToEven（向最近偶数舍入）规则舍入到 {spec.fractionBits} 位尾数后，产生了微小的正向舍入误差，因此精确存储值略大于 0.1。
                  </div>
                </div>
              )}
            </section>
          </div>

          <StepViewer title="IEEE 754 解码与重建步骤" steps={result.data.steps} />
        </div>
      )}
    </>
  );
};
