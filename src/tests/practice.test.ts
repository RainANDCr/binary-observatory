import { describe, expect, it } from 'vitest';
import {
  checkQuestionAnswer,
  generateDynamicQuestion,
  PRACTICE_QUESTIONS,
  QuestionTopic,
} from '../data/questions';

describe('Practice Question Validators & Dynamic Generator', () => {
  it('computes non-empty verified answers for every curated practice question', () => {
    for (const q of PRACTICE_QUESTIONS) {
      const answer = q.computeAnswer();
      expect(answer.length).toBeGreaterThan(0);
      expect(checkQuestionAnswer(q, answer).correct).toBe(true);
      expect(checkQuestionAnswer(q, 'WRONG_ANSWER_XYZ').correct).toBe(false);
    }
  });

  it('generates valid algorithm-verified dynamic questions for all 5 topics', () => {
    const topics: QuestionTopic[] = ['bases', 'integers', 'bitwise', 'overflow', 'ieee754'];
    for (const topic of topics) {
      for (let i = 0; i < 3; i++) {
        const q = generateDynamicQuestion(topic, 'intermediate');
        const answer = q.computeAnswer();
        expect(q.topic).toBe(topic);
        expect(answer.length).toBeGreaterThan(0);
        expect(checkQuestionAnswer(q, answer).correct).toBe(true);
      }
    }
  });
});
