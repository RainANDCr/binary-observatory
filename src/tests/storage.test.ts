import { describe, expect, it } from 'vitest';
import {
  createDefaultState,
  exportStateToJson,
  importStateFromJson,
} from '../storage/localStore';

describe('Local Storage JSON Backup & Validation', () => {
  it('round-trips valid state via JSON export and import', () => {
    const state = createDefaultState();
    state.theme = 'light';
    state.lastModule = 'ieee754-lab';
    state.bookmarkedTopics.push('twos-complement');
    state.practiceRecords['q-base-1'] = {
      questionId: 'q-base-1',
      attempts: 2,
      correctCount: 1,
      lastWrong: false,
      lastAnsweredAt: '2026-11-26T00:00:00.000Z',
    };

    const json = exportStateToJson(state);
    const imported = importStateFromJson(json);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.data.theme).toBe('light');
    expect(imported.data.lastModule).toBe('ieee754-lab');
    expect(imported.data.bookmarkedTopics).toEqual(['twos-complement']);
    expect(imported.data.practiceRecords['q-base-1'].attempts).toBe(2);
  });

  it('rejects malformed JSON and invalid schema versions safely', () => {
    expect(importStateFromJson('{bad json').ok).toBe(false);
    expect(importStateFromJson(JSON.stringify({ version: 99 })).ok).toBe(false);
    expect(
      importStateFromJson(JSON.stringify({ version: 1, theme: 'neon' })).ok
    ).toBe(false);
  });
});
