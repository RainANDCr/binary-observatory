import React, { useEffect, useRef, useState } from 'react';
import {
  exportStateToJson,
  importStateFromJson,
  loadPersistedState,
  ModuleId,
  ObservatoryPersistedState,
  SavedBookmark,
  savePersistedState,
} from '../storage/localStore';
import {
  IconAlert,
  IconBinary,
  IconBook,
  IconCheckSquare,
  IconCpu,
  IconGrid,
  IconMenu,
  IconMoon,
  IconSun,
  IconSwap,
  IconWave,
} from '../components/Icons';
import { OverviewModule } from '../modules/overview/OverviewModule';
import { BaseConverterModule } from '../modules/base-converter/BaseConverterModule';
import { IntegerLabModule } from '../modules/integer-lab/IntegerLabModule';
import { BitwiseLabModule } from '../modules/bitwise-lab/BitwiseLabModule';
import { OverflowLabModule } from '../modules/overflow-lab/OverflowLabModule';
import { Ieee754LabModule } from '../modules/ieee754-lab/Ieee754LabModule';
import { PracticeModule } from '../modules/practice/PracticeModule';
import { ReferenceModule } from '../modules/reference/ReferenceModule';

const NAV_ITEMS: Array<{
  id: ModuleId;
  label: string;
  en: string;
  icon: React.ReactNode;
}> = [
  { id: 'overview', label: '总览', en: 'Overview', icon: <IconGrid /> },
  { id: 'base-converter', label: '进制转换', en: 'Base Converter', icon: <IconSwap /> },
  { id: 'integer-lab', label: '整数编码实验室', en: 'Integer Lab', icon: <IconBinary /> },
  { id: 'bitwise-lab', label: '位运算实验室', en: 'Bitwise Lab', icon: <IconCpu /> },
  { id: 'overflow-lab', label: '溢出实验室', en: 'Overflow Lab', icon: <IconAlert /> },
  { id: 'ieee754-lab', label: '浮点数实验室', en: 'IEEE 754 Lab', icon: <IconWave /> },
  { id: 'practice', label: '练习中心', en: 'Practice', icon: <IconCheckSquare /> },
  { id: 'reference', label: '知识手册', en: 'Reference', icon: <IconBook /> },
];

export const App: React.FC = () => {
  const [persisted, setPersisted] = useState<ObservatoryPersistedState>(() =>
    loadPersistedState()
  );
  const [activeModule, setActiveModule] = useState<ModuleId>(() => persisted.lastModule);
  const [restoreBookmark, setRestoreBookmark] = useState<SavedBookmark | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{
    type: 'success' | 'danger';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', persisted.theme);
    savePersistedState(persisted);
  }, [persisted]);

  const handleNavigate = (module: ModuleId) => {
    setActiveModule(module);
    setMobileMenuOpen(false);
    setPersisted((prev) => ({ ...prev, lastModule: module }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleTheme = () => {
    setPersisted((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleRecordAnswer = (questionId: string, correct: boolean) => {
    setPersisted((prev) => {
      const existing = prev.practiceRecords[questionId];
      return {
        ...prev,
        practiceRecords: {
          ...prev.practiceRecords,
          [questionId]: {
            questionId,
            attempts: (existing?.attempts ?? 0) + 1,
            correctCount: (existing?.correctCount ?? 0) + (correct ? 1 : 0),
            lastWrong: !correct,
            lastAnsweredAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const handleToggleBookmark = (topicId: string) => {
    setPersisted((prev) => {
      const exists = prev.bookmarkedTopics.includes(topicId);
      return {
        ...prev,
        bookmarkedTopics: exists
          ? prev.bookmarkedTopics.filter((id) => id !== topicId)
          : [...prev.bookmarkedTopics, topicId],
      };
    });
  };

  const handleSaveExample = (item: Omit<SavedBookmark, 'id' | 'createdAt'>) => {
    const newBookmark: SavedBookmark = {
      ...item,
      id: `bm-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
    };
    setPersisted((prev) => ({
      ...prev,
      savedExamples: [newBookmark, ...prev.savedExamples].slice(0, 30),
    }));
  };

  const handleDeleteExample = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      savedExamples: prev.savedExamples.filter((b) => b.id !== id),
    }));
  };

  const handleRestoreExample = (bookmark: SavedBookmark) => {
    setRestoreBookmark({ ...bookmark });
    handleNavigate(bookmark.module);
  };

  const handleExportJson = () => {
    const json = exportStateToJson(persisted);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `binary-observatory-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage({ type: 'success', text: '已导出本地 JSON 备份文件。' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = importStateFromJson(text);
      if (!imported.ok) {
        setBackupMessage({
          type: 'danger',
          text: `导入失败（原数据已保留）：${imported.error}`,
        });
      } else {
        setPersisted(imported.data);
        setActiveModule(imported.data.lastModule);
        setBackupMessage({ type: 'success', text: 'JSON 备份校验通过并已恢复学习记录。' });
      }
    } catch {
      setBackupMessage({ type: 'danger', text: '读取文件失败，原数据已保留。' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="app-shell">
      {mobileMenuOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`} aria-label="主导航">
        <div className="brand">
          <div className="brand-code">
            <span className="brand-dot" />
            <span>BINARY OBSERVATORY</span>
          </div>
          <div className="brand-title">二进制观测站</div>
          <p className="brand-sub">Explore how computers represent numbers.</p>
        </div>

        <nav className="nav-list">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${activeModule === item.id ? 'active' : ''}`}
              aria-current={activeModule === item.id ? 'page' : undefined}
              onClick={() => handleNavigate(item.id)}
            >
              {item.icon}
              <span className="nav-item-text">
                <span>{item.label}</span>
                <span className="nav-item-en">{item.en}</span>
              </span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="btn btn-sm" onClick={handleToggleTheme}>
            {persisted.theme === 'dark' ? <IconSun /> : <IconMoon />}
            <span>{persisted.theme === 'dark' ? '切换浅色主题' : '切换深色主题'}</span>
          </button>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-sm"
              style={{ flex: 1 }}
              onClick={handleExportJson}
            >
              导出备份
            </button>
            <button
              type="button"
              className="btn btn-sm"
              style={{ flex: 1 }}
              onClick={() => fileInputRef.current?.click()}
            >
              导入备份
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
          </div>

          {backupMessage && (
            <div
              className={`banner ${backupMessage.type === 'success' ? 'banner-success' : 'banner-danger'}`}
              style={{ padding: '8px 10px', fontSize: 11.5 }}
            >
              <div>{backupMessage.text}</div>
            </div>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="mobile-topbar">
          <button
            type="button"
            className="btn btn-sm"
            aria-label="打开导航菜单"
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            <IconMenu />
            <span>菜单</span>
          </button>
          <span className="mono" style={{ fontWeight: 700, fontSize: 13 }}>
            BINARY OBSERVATORY
          </span>
          <button
            type="button"
            className="btn btn-sm"
            aria-label="切换主题"
            onClick={handleToggleTheme}
          >
            {persisted.theme === 'dark' ? <IconSun /> : <IconMoon />}
          </button>
        </header>

        <main className="main-content">
          {/* Keep all modules mounted so switching tabs never loses uncommitted user inputs */}
          <div style={{ display: activeModule === 'overview' ? 'contents' : 'none' }}>
            <OverviewModule
              persisted={persisted}
              onNavigate={handleNavigate}
              onRestoreBookmark={handleRestoreExample}
              onDeleteBookmark={handleDeleteExample}
            />
          </div>
          <div style={{ display: activeModule === 'base-converter' ? 'contents' : 'none' }}>
            <BaseConverterModule
              onSaveBookmark={handleSaveExample}
              restoreBookmark={restoreBookmark}
            />
          </div>
          <div style={{ display: activeModule === 'integer-lab' ? 'contents' : 'none' }}>
            <IntegerLabModule
              onSaveBookmark={handleSaveExample}
              restoreBookmark={restoreBookmark}
            />
          </div>
          <div style={{ display: activeModule === 'bitwise-lab' ? 'contents' : 'none' }}>
            <BitwiseLabModule
              onSaveBookmark={handleSaveExample}
              restoreBookmark={restoreBookmark}
            />
          </div>
          <div style={{ display: activeModule === 'overflow-lab' ? 'contents' : 'none' }}>
            <OverflowLabModule
              onSaveBookmark={handleSaveExample}
              restoreBookmark={restoreBookmark}
            />
          </div>
          <div style={{ display: activeModule === 'ieee754-lab' ? 'contents' : 'none' }}>
            <Ieee754LabModule
              onSaveBookmark={handleSaveExample}
              restoreBookmark={restoreBookmark}
            />
          </div>
          <div style={{ display: activeModule === 'practice' ? 'contents' : 'none' }}>
            <PracticeModule
              records={persisted.practiceRecords}
              onRecordAnswer={handleRecordAnswer}
              onNavigate={handleNavigate}
            />
          </div>
          <div style={{ display: activeModule === 'reference' ? 'contents' : 'none' }}>
            <ReferenceModule
              bookmarkedTopics={persisted.bookmarkedTopics}
              onToggleBookmark={handleToggleBookmark}
              onNavigate={handleNavigate}
            />
          </div>
        </main>
      </div>
    </div>
  );
};
