import React, { useMemo, useState } from 'react';
import {
  checkQuestionAnswer,
  Difficulty,
  generateDynamicQuestion,
  PRACTICE_QUESTIONS,
  PracticeQuestion,
  QuestionTopic,
} from '../../data/questions';
import { ModuleId, PracticeRecord } from '../../storage/localStore';

interface PracticeModuleProps {
  records: Record<string, PracticeRecord>;
  onRecordAnswer: (questionId: string, correct: boolean) => void;
  onNavigate: (module: ModuleId) => void;
}

type PracticeMode = 'all' | 'topic' | 'wrong';

export const PracticeModule: React.FC<PracticeModuleProps> = ({
  records,
  onRecordAnswer,
  onNavigate,
}) => {
  const [mode, setMode] = useState<PracticeMode>('all');
  const [topicFilter, setTopicFilter] = useState<QuestionTopic | 'all'>('all');
  const [diffFilter, setDiffFilter] = useState<Difficulty | 'all'>('all');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [dynamicQuestion, setDynamicQuestion] = useState<PracticeQuestion | null>(null);
  const [answerInput, setAnswerInput] = useState('');
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    expected: string;
    submitted: string;
  } | null>(null);

  const filteredQuestions = useMemo(() => {
    return PRACTICE_QUESTIONS.filter((q) => {
      if (mode === 'wrong' && !records[q.id]?.lastWrong) return false;
      if (topicFilter !== 'all' && q.topic !== topicFilter) return false;
      if (diffFilter !== 'all' && q.difficulty !== diffFilter) return false;
      return true;
    });
  }, [mode, topicFilter, diffFilter, records]);

  const activeQuestion: PracticeQuestion | null =
    dynamicQuestion ??
    (filteredQuestions.length > 0
      ? filteredQuestions[currentIdx % filteredQuestions.length]
      : null);

  const wrongCount = useMemo(
    () => Object.values(records).filter((r) => r.lastWrong).length,
    [records]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuestion || !answerInput.trim()) return;
    const res = checkQuestionAnswer(activeQuestion, answerInput);
    setFeedback({
      correct: res.correct,
      expected: res.expected,
      submitted: answerInput.trim(),
    });
    onRecordAnswer(activeQuestion.id, res.correct);
  };

  const handleNext = () => {
    setDynamicQuestion(null);
    setCurrentIdx((i) => i + 1);
    setAnswerInput('');
    setFeedback(null);
  };

  const handleRandom = () => {
    setDynamicQuestion(null);
    if (filteredQuestions.length <= 1) return;
    const next = Math.floor(Math.random() * filteredQuestions.length);
    setCurrentIdx(next);
    setAnswerInput('');
    setFeedback(null);
  };

  const handleGenerateNew = () => {
    setDynamicQuestion(generateDynamicQuestion(topicFilter, diffFilter));
    setAnswerInput('');
    setFeedback(null);
  };

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">MODULE F｜PRACTICE CENTER</div>
          <h1 className="module-title">练习中心</h1>
          <p className="module-desc">
            每道题目的标准答案均由本地核心算法实时核验，提交后提供分步解析、常见错因诊断与关联实验室入口，错题自动保存至本地。
          </p>
        </div>

        <div className="segmented" role="group" aria-label="练习模式">
          <button
            type="button"
            className={`segmented-btn ${mode === 'all' ? 'active' : ''}`}
            onClick={() => {
              setMode('all');
              setCurrentIdx(0);
              setFeedback(null);
            }}
          >
            全部题目 ({PRACTICE_QUESTIONS.length})
          </button>
          <button
            type="button"
            className={`segmented-btn ${mode === 'wrong' ? 'active' : ''}`}
            onClick={() => {
              setMode('wrong');
              setCurrentIdx(0);
              setFeedback(null);
            }}
          >
            错题重做 ({wrongCount})
          </button>
        </div>
      </div>

      {/* Filters */}
      <section className="panel">
        <div className="grid-2">
          <div className="field-group">
            <span className="field-label">按知识点筛选</span>
            <div className="segmented">
              {(
                [
                  ['all', '全部'],
                  ['bases', '进制'],
                  ['integers', '原反补'],
                  ['bitwise', '位运算'],
                  ['overflow', '溢出'],
                  ['ieee754', 'IEEE 754'],
                ] as Array<[QuestionTopic | 'all', string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`segmented-btn ${topicFilter === id ? 'active' : ''}`}
                  onClick={() => {
                    setTopicFilter(id);
                    setCurrentIdx(0);
                    setFeedback(null);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">按难度筛选</span>
            <div className="segmented">
              {(
                [
                  ['all', '全部难度'],
                  ['beginner', '入门'],
                  ['intermediate', '进阶'],
                  ['challenge', '挑战'],
                ] as Array<[Difficulty | 'all', string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`segmented-btn ${diffFilter === id ? 'active' : ''}`}
                  onClick={() => {
                    setDiffFilter(id);
                    setCurrentIdx(0);
                    setFeedback(null);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {!activeQuestion ? (
        <section className="panel">
          <div className="banner banner-info">
            <div className="banner-title">当前筛选条件下暂无题目</div>
            <div className="banner-detail">
              {mode === 'wrong'
                ? '目前没有待重做的错题！可切换到“全部题目”继续练习。'
                : '请放宽知识点或难度筛选条件。'}
            </div>
          </div>
        </section>
      ) : (
        <div className="lab-split">
          <section className="panel">
            <div className="panel-header">
              <div className="chip-row">
                <span className="badge badge-info">{activeQuestion.topicLabel}</span>
                <span
                  className={`badge ${
                    activeQuestion.difficulty === 'beginner'
                      ? 'badge-success'
                      : activeQuestion.difficulty === 'intermediate'
                      ? 'badge-cyan'
                      : 'badge-purple'
                  }`}
                >
                  {activeQuestion.difficultyLabel}
                </span>
                <span className="badge badge-info">
                  第 {(currentIdx % filteredQuestions.length) + 1} / {filteredQuestions.length} 题
                </span>
              </div>
              <div className="chip-row">
                <button type="button" className="btn btn-sm btn-primary" onClick={handleGenerateNew}>
                  生成新随机题
                </button>
                <button type="button" className="btn btn-sm" onClick={handleRandom}>
                  题库随机抽题
                </button>
                <button type="button" className="btn btn-sm" onClick={handleNext}>
                  下一题 →
                </button>
              </div>
            </div>

            <h2 style={{ margin: '6px 0 16px', fontSize: 18, lineHeight: 1.5 }}>
              {activeQuestion.prompt}
            </h2>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field-group">
                <label htmlFor="practice-answer" className="field-label">
                  你的答案（{activeQuestion.inputHint}）
                </label>
                <input
                  id="practice-answer"
                  className="text-input"
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  placeholder={activeQuestion.inputHint}
                />
              </div>

              <div className="chip-row">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!answerInput.trim()}
                >
                  提交并校验
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => onNavigate(activeQuestion.relatedModule)}
                >
                  打开对应实验室验证 →
                </button>
              </div>
            </form>

            {feedback && (
              <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className={`banner ${feedback.correct ? 'banner-success' : 'banner-danger'}`}>
                  <div className="banner-title">
                    {feedback.correct
                      ? '回答正确！算法核验通过'
                      : `回答有误：你的答案是 ${feedback.submitted}，正确答案为 ${feedback.expected}`}
                  </div>
                  {!feedback.correct && (
                    <div className="banner-detail">错因排查提示：{activeQuestion.wrongHint}</div>
                  )}
                </div>

                <div className="panel" style={{ background: 'var(--bg-panel-elevated)' }}>
                  <h3 className="panel-title" style={{ marginBottom: 8 }}>关键计算步骤</h3>
                  <ol style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {activeQuestion.steps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                </div>
              </div>
            )}
          </section>

          {/* Question Navigator List */}
          <section className="panel">
            <h3 className="panel-title" style={{ marginBottom: 10 }}>题库列表与记录</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {filteredQuestions.map((q, idx) => {
                const rec = records[q.id];
                const isActive = q.id === activeQuestion.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    className="nav-item"
                    style={{
                      borderColor: isActive ? 'var(--accent-cyan)' : 'var(--border-subtle)',
                      background: isActive ? 'var(--accent-blue-soft)' : undefined,
                      justifyContent: 'space-between',
                    }}
                    onClick={() => {
                      setDynamicQuestion(null);
                      setCurrentIdx(idx);
                      setAnswerInput('');
                      setFeedback(null);
                    }}
                  >
                    <span style={{ fontSize: 12.5 }}>
                      [{q.topicLabel}] {q.prompt.slice(0, 22)}...
                    </span>
                    {rec ? (
                      <span className={`badge ${rec.lastWrong ? 'badge-warning' : 'badge-success'}`}>
                        {rec.lastWrong ? '待复习' : '已掌握'}
                      </span>
                    ) : (
                      <span className="badge badge-info">未做</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </>
  );
};
