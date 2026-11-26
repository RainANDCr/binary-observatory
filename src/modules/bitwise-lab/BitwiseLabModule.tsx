import React, { useEffect, useMemo, useState } from 'react';
import { BITWISE_WIDTHS, BitwiseWidth } from '../../core/types';
import {
  BitwiseOp,
  computeBitwiseBinary,
  computeBitwiseNot,
} from '../../core/bitwise/operations';
import { computeShift } from '../../core/bitwise/shifts';
import { SavedBookmark } from '../../storage/localStore';
import { BitField } from '../../components/BitField/BitField';
import { BookmarkButton } from '../../components/BookmarkButton/BookmarkButton';
import { CopyButton } from '../../components/CopyButton/CopyButton';
import { ErrorBanner } from '../../components/ErrorBanner/ErrorBanner';
import { StepViewer } from '../../components/StepViewer/StepViewer';

interface BitwiseLabModuleProps {
  onSaveBookmark?: (bookmark: Omit<SavedBookmark, 'id' | 'createdAt'>) => void;
  restoreBookmark?: SavedBookmark | null;
}

const OPS: Array<{ id: BitwiseOp; label: string; symbol: string }> = [
  { id: 'AND', label: 'AND 按位与', symbol: '&' },
  { id: 'OR', label: 'OR 按位或', symbol: '|' },
  { id: 'XOR', label: 'XOR 按位异或', symbol: '^' },
  { id: 'NOT', label: 'NOT 按位取反', symbol: '~' },
  { id: 'SHL', label: '左移', symbol: '<<' },
  { id: 'LSR', label: '逻辑右移', symbol: '>>>' },
  { id: 'ASR', label: '算术右移', symbol: '>>' },
];

function adjustBitsWidth(bits: string, nextWidth: BitwiseWidth): string {
  const clean = bits.replace(/\s+/g, '');
  if (!/^[01]+$/.test(clean)) return '0'.repeat(nextWidth);
  if (clean.length < nextWidth) return clean.padStart(nextWidth, '0');
  return clean.slice(clean.length - nextWidth);
}

export const BitwiseLabModule: React.FC<BitwiseLabModuleProps> = ({
  onSaveBookmark,
  restoreBookmark,
}) => {
  const [width, setWidth] = useState<BitwiseWidth>(8);
  const [op, setOp] = useState<BitwiseOp>('AND');
  const [bitsA, setBitsA] = useState('10101010');
  const [bitsB, setBitsB] = useState('11001100');
  const [shiftAmount, setShiftAmount] = useState(2);

  // Step-by-step playback state
  const [activeBitIdx, setActiveBitIdx] = useState<number | null>(null);
  const [shiftStep, setShiftStep] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(500);

  useEffect(() => {
    if (!restoreBookmark || restoreBookmark.module !== 'bitwise-lab' || !restoreBookmark.payload) return;
    const p = restoreBookmark.payload;
    if (p.width === 8 || p.width === 16 || p.width === 32 || p.width === 64) setWidth(p.width);
    if (
      p.op === 'AND' ||
      p.op === 'OR' ||
      p.op === 'XOR' ||
      p.op === 'NOT' ||
      p.op === 'SHL' ||
      p.op === 'LSR' ||
      p.op === 'ASR'
    ) {
      setOp(p.op);
    }
    if (typeof p.bitsA === 'string') setBitsA(p.bitsA);
    if (typeof p.bitsB === 'string') setBitsB(p.bitsB);
    if (typeof p.shiftAmount === 'number') setShiftAmount(p.shiftAmount);
    setShiftStep(null);
    setActiveBitIdx(null);
    setIsPlaying(false);
  }, [restoreBookmark]);

  const isBinaryOp = op === 'AND' || op === 'OR' || op === 'XOR';
  const isShiftOp = op === 'SHL' || op === 'LSR' || op === 'ASR';
  const effectiveShiftAmount = shiftStep !== null ? Math.min(shiftStep, shiftAmount) : shiftAmount;

  const opResult = useMemo(() => {
    if (op === 'AND' || op === 'OR' || op === 'XOR') {
      return { kind: 'bitwise' as const, res: computeBitwiseBinary(op, bitsA, bitsB, width) };
    }
    if (op === 'NOT') {
      return { kind: 'bitwise' as const, res: computeBitwiseNot(bitsA, width) };
    }
    return { kind: 'shift' as const, res: computeShift(op, bitsA, effectiveShiftAmount, width) };
  }, [op, bitsA, bitsB, effectiveShiftAmount, width]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      if (isShiftOp) {
        setShiftStep((prev) => {
          const cur = prev ?? 0;
          if (cur >= shiftAmount) {
            setIsPlaying(false);
            return shiftAmount;
          }
          return cur + 1;
        });
      } else {
        setActiveBitIdx((prev) => {
          if (prev === null) return width - 1;
          if (prev <= 0) {
            setIsPlaying(false);
            return 0;
          }
          return prev - 1;
        });
      }
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, speedMs, width, isShiftOp, shiftAmount]);

  const handleWidthChange = (nextWidth: BitwiseWidth) => {
    setWidth(nextWidth);
    setBitsA((prev) => adjustBitsWidth(prev, nextWidth));
    setBitsB((prev) => adjustBitsWidth(prev, nextWidth));
    setShiftAmount((prev) => Math.min(prev, nextWidth));
    setActiveBitIdx(null);
    setIsPlaying(false);
  };

  const toggleBit = (setter: React.Dispatch<React.SetStateAction<string>>, current: string, idx: number) => {
    const flipped =
      current.slice(0, idx) + (current[idx] === '0' ? '1' : '0') + current.slice(idx + 1);
    setter(flipped);
  };

  const handleSingleStep = () => {
    setIsPlaying(false);
    if (isShiftOp) {
      setShiftStep((prev) => {
        if (prev === null || prev >= shiftAmount) return Math.min(1, shiftAmount);
        return prev + 1;
      });
      return;
    }
    setActiveBitIdx((prev) => {
      if (prev === null || prev <= 0) return width - 1;
      return prev - 1;
    });
  };

  const handleResetPlayback = () => {
    setIsPlaying(false);
    setActiveBitIdx(null);
    setShiftStep(null);
  };

  const activeBitDetail = useMemo(() => {
    if (activeBitIdx === null || opResult.kind !== 'bitwise' || !opResult.res.ok) return null;
    return opResult.res.data.bitDetails.find((d) => d.bitIndex === activeBitIdx) ?? null;
  }, [activeBitIdx, opResult]);

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">MODULE C｜BITWISE LAB</div>
          <h1 className="module-title">位运算实验室</h1>
          <p className="module-desc">
            逐位观察 AND、OR、XOR、NOT 与左移、逻辑右移、算术右移的执行过程。所有运算基于 BigInt 与显式位宽掩码，64 位运算不会被截断为 32 位。
          </p>
        </div>

        <div className="chip-row">
          {onSaveBookmark && (
            <BookmarkButton
              module="bitwise-lab"
              title={`${width}位位运算：${op}`}
              summary={
                isShiftOp
                  ? `${width}-bit ${op} (${shiftAmount} 位)`
                  : `${width}-bit ${op} · A=${bitsA.slice(0, 8)}${bitsA.length > 8 ? '...' : ''}`
              }
              payload={{ width, op, bitsA, bitsB, shiftAmount }}
              onSave={onSaveBookmark}
            />
          )}
          <div className="segmented" role="group" aria-label="位运算位宽">
            {BITWISE_WIDTHS.map((w) => (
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
          <div className="segmented" role="group" aria-label="选择位运算符">
            {OPS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`segmented-btn ${op === item.id ? 'active' : ''}`}
                onClick={() => {
                  setOp(item.id);
                  setActiveBitIdx(null);
                  setIsPlaying(false);
                }}
              >
                {item.label} ({item.symbol})
              </button>
            ))}
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 14 }}>
          <div className="field-group">
            <label htmlFor="bw-a" className="field-label">操作数 A（{width} 位二进制）</label>
            <input
              id="bw-a"
              className="text-input"
              value={bitsA}
              onChange={(e) => setBitsA(e.target.value)}
            />
          </div>

          {isBinaryOp && (
            <div className="field-group">
              <label htmlFor="bw-b" className="field-label">操作数 B（{width} 位二进制）</label>
              <input
                id="bw-b"
                className="text-input"
                value={bitsB}
                onChange={(e) => setBitsB(e.target.value)}
              />
            </div>
          )}

          {isShiftOp && (
            <div className="field-group">
              <label htmlFor="bw-shift" className="field-label">
                移位位数（0 – {width}）：{shiftAmount}
              </label>
              <input
                id="bw-shift"
                type="number"
                min={0}
                max={width}
                className="text-input"
                value={shiftAmount}
                onChange={(e) => setShiftAmount(Number(e.target.value))}
              />
            </div>
          )}
        </div>

        <div className="chip-row">
          <span className="field-label">教学示例：</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setWidth(8);
              setOp('AND');
              setBitsA('10101010');
              setBitsB('11001100');
              handleResetPlayback();
            }}
          >
            10101010 AND 11001100
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setWidth(8);
              setOp('OR');
              setBitsA('10101010');
              setBitsB('11001100');
              handleResetPlayback();
            }}
          >
            10101010 OR 11001100
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setWidth(8);
              setOp('XOR');
              setBitsA('10101010');
              setBitsB('11001100');
              handleResetPlayback();
            }}
          >
            10101010 XOR 11001100
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setWidth(8);
              setOp('ASR');
              setBitsA('11110000');
              setShiftAmount(2);
              handleResetPlayback();
            }}
          >
            负数 -16 算术右移 2 位
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setWidth(8);
              setOp('LSR');
              setBitsA('11110000');
              setShiftAmount(2);
              handleResetPlayback();
            }}
          >
            负数 -16 逻辑右移 2 位
          </button>
        </div>
      </section>

      {!opResult.res.ok ? (
        <ErrorBanner error={opResult.res.error} />
      ) : (
        <div className="lab-split">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Aligned Bit Visualizer */}
            <section className="panel">
              <div className="panel-header">
                <h2 className="panel-title">对齐位格观测台（点击 A/B 位格可直接翻转）</h2>
                <div className="chip-row">
                  <button type="button" className="btn btn-sm btn-primary" onClick={handleSingleStep}>
                    {isShiftOp
                      ? `单步移位 (${effectiveShiftAmount}/${shiftAmount})`
                      : '单步执行'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      if (isShiftOp) {
                        if (shiftStep === null || shiftStep >= shiftAmount) setShiftStep(0);
                      } else if (activeBitIdx === null || activeBitIdx === 0) {
                        setActiveBitIdx(width - 1);
                      }
                      setIsPlaying((p) => !p);
                    }}
                  >
                    {isPlaying ? '暂停' : '自动播放'}
                  </button>
                  <button type="button" className="btn btn-sm" onClick={handleResetPlayback}>
                    重置
                  </button>
                  <select
                    aria-label="播放速度"
                    className="select-input"
                    style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                    value={speedMs}
                    onChange={(e) => setSpeedMs(Number(e.target.value))}
                  >
                    <option value={900}>慢速</option>
                    <option value={500}>中速</option>
                    <option value={250}>快速</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div className="field-label" style={{ marginBottom: 6 }}>
                    操作数 A
                  </div>
                  <BitField
                    bits={opResult.res.data.bitsA}
                    editable
                    highlightedBitIndex={activeBitIdx}
                    getRole={(_, strIdx) => {
                      if (opResult.kind === 'shift' && opResult.res.ok) {
                        const s = opResult.res.data.shiftAmount;
                        if (op === 'SHL' && strIdx < s) return 'shifted-out';
                        if ((op === 'LSR' || op === 'ASR') && strIdx >= width - s) return 'shifted-out';
                      }
                      return strIdx === 0 ? 'sign' : 'default';
                    }}
                    onToggleBit={(idx) => toggleBit(setBitsA, opResult.res.ok ? opResult.res.data.bitsA : bitsA, idx)}
                  />
                </div>

                {opResult.kind === 'bitwise' && opResult.res.data.bitsB && (
                  <div>
                    <div className="field-label" style={{ marginBottom: 6 }}>
                      操作数 B
                    </div>
                    <BitField
                      bits={opResult.res.data.bitsB}
                      editable
                      highlightedBitIndex={activeBitIdx}
                      onToggleBit={(idx) =>
                        toggleBit(setBitsB, opResult.res.ok && opResult.res.data.bitsB ? opResult.res.data.bitsB : bitsB, idx)
                      }
                    />
                  </div>
                )}

                <div style={{ borderTop: '1px dashed var(--border-strong)', paddingTop: 12 }}>
                  <div className="panel-header" style={{ marginBottom: 6 }}>
                    <span className="field-label" style={{ color: 'var(--accent-cyan)' }}>
                      运算结果（{op}）
                    </span>
                    <CopyButton value={opResult.res.data.resultBits} label="复制结果位串" />
                  </div>
                  <BitField
                    bits={opResult.res.data.resultBits}
                    highlightedBitIndex={activeBitIdx}
                    getRole={(_, strIdx) => {
                      if (opResult.kind === 'shift' && opResult.res.ok) {
                        const s = opResult.res.data.shiftAmount;
                        if (op === 'SHL' && strIdx >= width - s) return 'filled';
                        if ((op === 'LSR' || op === 'ASR') && strIdx < s) return 'filled';
                      }
                      return 'default';
                    }}
                    onSelectBit={(bIdx) => setActiveBitIdx(bIdx)}
                  />
                </div>

                {isShiftOp && opResult.kind === 'shift' && (
                  <div className="chip-row">
                    <span className="badge badge-warning">
                      虚线琥珀色 = 移出位（{opResult.res.data.shiftedOutBits || '无'}）
                    </span>
                    <span className="badge badge-success">
                      绿色 = 补入位（{opResult.res.data.filledBits || '无'}）
                    </span>
                  </div>
                )}

                {activeBitDetail && (
                  <div className="banner banner-info">
                    <div className="banner-title">
                      当前观察位：bit {activeBitDetail.bitIndex}
                    </div>
                    <div className="banner-detail">{activeBitDetail.explanation}</div>
                  </div>
                )}
              </div>
            </section>

            {/* Result Summary Metrics */}
            <section className="grid-4">
              <div className="metric-box">
                <span className="metric-label">十六进制 (HEX)</span>
                <span className="metric-value" style={{ color: 'var(--accent-purple)' }}>
                  0x{opResult.res.data.hex}
                </span>
              </div>
              <div className="metric-box">
                <span className="metric-label">无符号十进制</span>
                <span className="metric-value">{opResult.res.data.unsignedValue.toString(10)}</span>
              </div>
              <div className="metric-box">
                <span className="metric-label">有符号补码解释</span>
                <span className="metric-value" style={{ color: 'var(--accent-cyan)' }}>
                  {opResult.res.data.signedValue.toString(10)}
                </span>
              </div>
              <div className="metric-box">
                <span className="metric-label">当前位宽</span>
                <span className="metric-value">{width} 位</span>
              </div>
            </section>
          </div>

          <StepViewer title="位运算执行说明" steps={opResult.res.data.steps} />
        </div>
      )}
    </>
  );
};
