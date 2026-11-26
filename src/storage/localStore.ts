export type ThemeMode = 'dark' | 'light';

export type ModuleId =
  | 'overview'
  | 'base-converter'
  | 'integer-lab'
  | 'bitwise-lab'
  | 'overflow-lab'
  | 'ieee754-lab'
  | 'practice'
  | 'reference';

export interface PracticeRecord {
  questionId: string;
  attempts: number;
  correctCount: number;
  lastWrong: boolean;
  lastAnsweredAt: string;
}

export interface SavedBookmark {
  id: string;
  module: ModuleId;
  title: string;
  summary: string;
  payload?: Record<string, string | number | boolean>;
  createdAt: string;
}

export interface ObservatoryPersistedState {
  version: 1;
  theme: ThemeMode;
  lastModule: ModuleId;
  bookmarkedTopics: string[];
  savedExamples: SavedBookmark[];
  practiceRecords: Record<string, PracticeRecord>;
  updatedAt: string;
}

export const STORAGE_KEY = 'binary_observatory_state_v1';

const VALID_MODULES: ReadonlySet<string> = new Set<ModuleId>([
  'overview',
  'base-converter',
  'integer-lab',
  'bitwise-lab',
  'overflow-lab',
  'ieee754-lab',
  'practice',
  'reference',
]);

export function createDefaultState(): ObservatoryPersistedState {
  return {
    version: 1,
    theme: 'dark',
    lastModule: 'overview',
    bookmarkedTopics: [],
    savedExamples: [],
    practiceRecords: {},
    updatedAt: new Date().toISOString(),
  };
}

export function validatePersistedState(
  raw: unknown
): { ok: true; data: ObservatoryPersistedState } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: '备份文件根节点必须是 JSON 对象。' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) {
    return { ok: false, error: `不支持的备份版本：${String(obj.version)}（仅支持 version: 1）。` };
  }
  if (obj.theme !== 'dark' && obj.theme !== 'light') {
    return { ok: false, error: '主题字段 theme 必须为 "dark" 或 "light"。' };
  }
  if (typeof obj.lastModule !== 'string' || !VALID_MODULES.has(obj.lastModule)) {
    return { ok: false, error: `无效的模块标识 lastModule：${String(obj.lastModule)}。` };
  }
  if (!Array.isArray(obj.bookmarkedTopics) || !obj.bookmarkedTopics.every((x) => typeof x === 'string')) {
    return { ok: false, error: 'bookmarkedTopics 字段必须是字符串数组。' };
  }
  if (!Array.isArray(obj.savedExamples)) {
    return { ok: false, error: 'savedExamples 字段必须是数组。' };
  }
  for (const item of obj.savedExamples) {
    if (
      !item ||
      typeof item !== 'object' ||
      typeof (item as Record<string, unknown>).id !== 'string' ||
      typeof (item as Record<string, unknown>).title !== 'string' ||
      typeof (item as Record<string, unknown>).module !== 'string' ||
      !VALID_MODULES.has((item as Record<string, unknown>).module as string)
    ) {
      return { ok: false, error: 'savedExamples 中存在格式错误的收藏条目。' };
    }
  }
  if (!obj.practiceRecords || typeof obj.practiceRecords !== 'object' || Array.isArray(obj.practiceRecords)) {
    return { ok: false, error: 'practiceRecords 字段必须是键值对象。' };
  }
  for (const [key, rec] of Object.entries(obj.practiceRecords as Record<string, unknown>)) {
    if (!rec || typeof rec !== 'object') {
      return { ok: false, error: `练习记录 ${key} 格式无效。` };
    }
    const r = rec as Record<string, unknown>;
    if (
      typeof r.questionId !== 'string' ||
      typeof r.attempts !== 'number' ||
      typeof r.correctCount !== 'number' ||
      typeof r.lastWrong !== 'boolean'
    ) {
      return { ok: false, error: `练习记录 ${key} 缺少必要字段或类型不匹配。` };
    }
  }

  return {
    ok: true,
    data: {
      version: 1,
      theme: obj.theme,
      lastModule: obj.lastModule as ModuleId,
      bookmarkedTopics: [...(obj.bookmarkedTopics as string[])],
      savedExamples: [...(obj.savedExamples as SavedBookmark[])],
      practiceRecords: { ...(obj.practiceRecords as Record<string, PracticeRecord>) },
      updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    },
  };
}

export function loadPersistedState(): ObservatoryPersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed: unknown = JSON.parse(raw);
    const validated = validatePersistedState(parsed);
    return validated.ok ? validated.data : createDefaultState();
  } catch {
    return createDefaultState();
  }
}

export function savePersistedState(state: ObservatoryPersistedState): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...state, updatedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function exportStateToJson(state: ObservatoryPersistedState): string {
  return JSON.stringify(
    { ...state, updatedAt: new Date().toISOString() },
    null,
    2
  );
}

export function importStateFromJson(
  jsonText: string
): { ok: true; data: ObservatoryPersistedState } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    return validatePersistedState(parsed);
  } catch {
    return { ok: false, error: 'JSON 解析失败：请确认文件是合法的 UTF-8 JSON 格式。' };
  }
}
