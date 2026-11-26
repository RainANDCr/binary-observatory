import React, { useMemo, useState } from 'react';
import { convertBase } from '../../core/bases/convertBase';
import { Radix } from '../../core/types';
import { ModuleId, ObservatoryPersistedState, SavedBookmark } from '../../storage/localStore';
import { CopyButton } from '../../components/CopyButton/CopyButton';
import { ErrorBanner } from '../../components/ErrorBanner/ErrorBanner';

interface OverviewModuleProps {
  persisted: ObservatoryPersistedState;
  onNavigate: (module: ModuleId) => void;
  onRestoreBookmark: (bookmark: SavedBookmark) => void;
  onDeleteBookmark: (id: string) => void;
}

const LAB_CARDS: Array<{
  id: ModuleId;
  kicker: string;
  title: string;
  desc: string;
  tags: string[];
}> = [
  {
    id: 'base-converter',
    kicker: 'MODULE A',
    title: '进制转换器 Base Converter',
    desc: '二进制、八进制、十进制、十六进制互转，查看除 2 取余、位权展开、3/4 位分组与小数乘 2 取整过程。',
    tags: ['2/8/10/16 进制', 'BigInt 精度', '步骤拆解'],
  },
  {
    id: 'integer-lab',
    kicker: 'MODULE B',
    title: '整数编码实验室 Integer Lab',
    desc: '4/8/16/32/64 位无符号整数及原码、反码、补码对比，支持点击位格翻转、-0 对比与最小负数边界验证。',
    tags: ['原码/反码/补码', '64位精确', '正负零'],
  },
  {
    id: 'bitwise-lab',
    kicker: 'MODULE C',
    title: '位运算实验室 Bitwise Lab',
    desc: 'AND/OR/XOR/NOT 及左移、逻辑右移、算术右移逐位可视化，支持单步执行、自动播放与移出/补入位标示。',
    tags: ['逐位动画', '逻辑 vs 算术右移', '64位掩码'],
  },
  {
    id: 'overflow-lab',
    kicker: 'MODULE D',
    title: '溢出实验室 Overflow Lab',
    desc: '对比精确数学结果与定长位串结果，直观区分最高位进位（Carry）与有符号补码溢出（Overflow）及范围绕回。',
    tags: ['进位 ≠ 溢出', '范围尺', '模 2ⁿ 绕回'],
  },
  {
    id: 'ieee754-lab',
    kicker: 'MODULE E',
    title: '浮点数实验室 IEEE 754 Lab',
    desc: '拆解 binary32 / binary64 的 Sign、Exponent、Fraction 字段，精确重建存储值，探索 0.1 舍入、非正规数与 NaN。',
    tags: ['binary32/64', '精确十进制展开', '位级编辑'],
  },
  {
    id: 'practice',
    kicker: 'MODULE F',
    title: '练习中心 Practice',
    desc: '按知识点与难度练习进制、补码、位运算、溢出与 IEEE 754，支持算法核验、错因诊断与错题重做。',
    tags: ['算法校验', '分步解析', '错题本'],
  },
];

export const OverviewModule: React.FC<OverviewModuleProps> = ({
  persisted,
  onNavigate,
  onRestoreBookmark,
  onDeleteBookmark,
}) => {
  const [quickInput, setQuickInput] = useState('42');
  const [quickBase, setQuickBase] = useState<Radix>(10);

  const quickResult = useMemo(
    () => convertBase(quickInput, quickBase, 8),
    [quickInput, quickBase]
  );

  const practiceStats = useMemo(() => {
    const records = Object.values(persisted.practiceRecords);
    const totalAttempts = records.reduce((s, r) => s + r.attempts, 0);
    const totalCorrect = records.reduce((s, r) => s + r.correctCount, 0);
    const wrongCount = records.filter((r) => r.lastWrong).length;
    return { answered: records.length, totalAttempts, totalCorrect, wrongCount };
  }, [persisted.practiceRecords]);

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">OBSERVATORY OVERVIEW｜总览</div>
          <h1 className="module-title">BINARY OBSERVATORY｜二进制观测站</h1>
          <p className="module-desc">
            Explore how computers represent numbers. 面向计算机专业学生的本地优先数字表示交互实验室——所有结果均由本地确定性算法（BigInt 与 IEEE 754 DataView）实时计算，不依赖网络与外部 API。
          </p>
        </div>
        <div className="chip-row">
          <span className="badge badge-cyan">本地优先 · 离线可用</span>
          <span className="badge badge-info">4 / 8 / 16 / 32 / 64 位</span>
          <span className="badge badge-purple">IEEE 754 binary32 / 64</span>
        </div>
      </div>

      {/* Quick Converter Panel */}
      <section className="panel" aria-label="快速进制观测面板">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">快速转换观测面板</h2>
            <p className="panel-subtitle">输入任意整数，即时观察四种进制表示，或进入完整实验室查看步骤拆解。</p>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onNavigate('base-converter')}
          >
            打开完整进制转换器 →
          </button>
        </div>

        <div className="grid-2" style={{ marginBottom: 14 }}>
          <div className="field-group">
            <label htmlFor="quick-input" className="field-label">输入整数</label>
            <input
              id="quick-input"
              className="text-input"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder="例如 42、255、FF"
            />
          </div>
          <div className="field-group">
            <span className="field-label">输入进制</span>
            <div className="segmented" role="group" aria-label="快速转换输入进制">
              {([2, 8, 10, 16] as Radix[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`segmented-btn ${quickBase === r ? 'active' : ''}`}
                  onClick={() => setQuickBase(r)}
                >
                  Base {r}
                </button>
              ))}
            </div>
          </div>
        </div>

        {!quickResult.ok ? (
          <ErrorBanner error={quickResult.error} />
        ) : (
          <div className="grid-4">
            <div className="metric-box">
              <div className="metric-label">
                <span>二进制 (BIN)</span>
                <CopyButton value={quickResult.data.binary} label="复制" />
              </div>
              <div className="metric-value">{quickResult.data.groupedBinary}</div>
            </div>
            <div className="metric-box">
              <div className="metric-label">
                <span>八进制 (OCT)</span>
                <CopyButton value={quickResult.data.octal} label="复制" />
              </div>
              <div className="metric-value">{quickResult.data.octal}</div>
            </div>
            <div className="metric-box">
              <div className="metric-label">
                <span>十进制 (DEC)</span>
                <CopyButton value={quickResult.data.decimal} label="复制" />
              </div>
              <div className="metric-value">{quickResult.data.decimal}</div>
            </div>
            <div className="metric-box">
              <div className="metric-label">
                <span>十六进制 (HEX)</span>
                <CopyButton value={quickResult.data.hex} label="复制" />
              </div>
              <div className="metric-value">0x{quickResult.data.hex}</div>
            </div>
          </div>
        )}
      </section>

      {/* Lab Cards */}
      <section>
        <div className="panel-header" style={{ marginBottom: 12 }}>
          <h2 className="panel-title">核心实验室入口</h2>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate('reference')}>
            查阅知识手册 →
          </button>
        </div>
        <div className="grid-3">
          {LAB_CARDS.map((card) => (
            <article key={card.id} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="module-kicker">{card.kicker}</div>
              <h3 style={{ margin: 0, fontSize: 16 }}>{card.title}</h3>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', flex: 1 }}>
                {card.desc}
              </p>
              <div className="chip-row">
                {card.tags.map((t) => (
                  <span key={t} className="badge badge-info">{t}</span>
                ))}
              </div>
              <div style={{ paddingTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onNavigate(card.id)}
                >
                  进入实验室
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Knowledge Map & Local Progress */}
      <section className="grid-2">
        <div className="panel">
          <h3 className="panel-title" style={{ marginBottom: 10 }}>核心知识学习路线</h3>
          <ol style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <li><strong>进制与位权：</strong>理解同一数学值在不同基数下的展开与分组映射。</li>
            <li><strong>定长整数与补码：</strong>理解为什么计算机采用补码统一加减法并消除负零。</li>
            <li><strong>位运算与移位：</strong>区分逻辑右移（无符号）与算术右移（保留符号位）。</li>
            <li><strong>定长溢出：</strong>区分硬件最高位进位（Carry）与有符号补码溢出（Overflow）。</li>
            <li><strong>IEEE 754 浮点：</strong>理解隐含前导 1、阶码偏置 Bias、非正规数与舍入误差。</li>
          </ol>
        </div>

        <div className="panel">
          <h3 className="panel-title" style={{ marginBottom: 10 }}>本地学习状态</h3>
          <div className="grid-2" style={{ marginBottom: 12 }}>
            <div className="metric-box">
              <span className="metric-label">已练习题数</span>
              <span className="metric-value">{practiceStats.answered}</span>
            </div>
            <div className="metric-box">
              <span className="metric-label">待复习错题</span>
              <span className="metric-value" style={{ color: practiceStats.wrongCount > 0 ? 'var(--accent-amber)' : 'var(--accent-emerald)' }}>
                {practiceStats.wrongCount}
              </span>
            </div>
            <div className="metric-box">
              <span className="metric-label">累计正确 / 提交</span>
              <span className="metric-value">
                {practiceStats.totalCorrect} / {practiceStats.totalAttempts}
              </span>
            </div>
            <div className="metric-box">
              <span className="metric-label">标记知识点</span>
              <span className="metric-value">{persisted.bookmarkedTopics.length}</span>
            </div>
          </div>
          <p className="panel-subtitle">
            数据仅保存在本机浏览器 localStorage 中，可通过左侧栏“数据备份”随时导出或导入 JSON。
          </p>
        </div>
      </section>

      {/* Saved Examples */}
      <section className="panel" aria-label="用户收藏的实验示例">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">我的收藏示例</h3>
            <p className="panel-subtitle">在任意实验室点击“收藏当前示例”，即可在此一键恢复当时的输入与位宽参数。</p>
          </div>
          <span className="badge badge-cyan">{persisted.savedExamples.length} 个收藏</span>
        </div>

        {persisted.savedExamples.length === 0 ? (
          <div className="banner banner-info">
            <div className="banner-title">暂无收藏示例</div>
            <div className="banner-detail">
              前往进制转换、整数编码、位运算、溢出或 IEEE 754 实验室，点击右上角“☆ 收藏当前示例”即可保存。
            </div>
          </div>
        ) : (
          <div className="grid-3">
            {persisted.savedExamples.map((item) => (
              <div key={item.id} className="metric-box" style={{ gap: 8 }}>
                <div className="metric-label">
                  <span className="badge badge-info">{item.module}</span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onDeleteBookmark(item.id)}
                  >
                    删除
                  </button>
                </div>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>{item.title}</div>
                <div className="panel-subtitle mono">{item.summary}</div>
                <div style={{ paddingTop: 2 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onRestoreBookmark(item)}
                  >
                    打开并恢复 →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
};
