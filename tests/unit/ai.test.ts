import { describe, expect, it } from 'vitest';
import { INFINITE_ONLY_CATEGORIES } from '../../src/data/categories/infinite.ts';
import { extractText, parseJsonLoose } from '../../worker/gemini.ts';
import { interpretVerdict } from '../../worker/judge.ts';
import { assembleCategory, maxAnswerOverlap } from '../../worker/generate.ts';
import { ALL_CATEGORIES } from '../../src/data/editions/index.ts';

const cat = INFINITE_ONLY_CATEGORIES.find((c) => c.id === 'sa-girlfriends')!;

describe('AI referee verdicts', () => {
  it('accepts a confident match to a listed answer', () => {
    expect(
      interpretVerdict(cat, { verdict: 'existing', answer_id: 'katie-zhan', confidence: 0.9, explanation: 'x' }, 'the nurse', false)
    ).toEqual({ verdict: 'existing', answerId: 'katie-zhan' });
  });

  it('rejects low confidence and unknown answer ids', () => {
    expect(interpretVerdict(cat, { verdict: 'existing', answer_id: 'katie-zhan', confidence: 0.4, explanation: 'x' }, 'k', false).verdict).toBe('wrong');
    expect(interpretVerdict(cat, { verdict: 'existing', answer_id: 'made-up', confidence: 0.99, explanation: 'x' }, 'k', false).verdict).toBe('wrong');
  });

  it('creates a new answer only when new answers are allowed', () => {
    const raw = { verdict: 'new' as const, canonical_name: 'Test Person', confidence: 0.95, explanation: 'A true fact.' };
    const daily = interpretVerdict(cat, raw, 'test person', false);
    expect(daily.verdict).toBe('wrong');
    const inf = interpretVerdict(cat, raw, 'tester', true);
    expect(inf.verdict).toBe('create');
    if (inf.verdict === 'create') {
      expect(inf.answer).toMatchObject({ id: 'x-test-person', name: 'Test Person', tier: 'fan-pick', aliases: ['tester'] });
    }
  });

  it('maps a "new" verdict that is really a listed answer back to it', () => {
    const r = interpretVerdict(cat, { verdict: 'new', canonical_name: 'Denise Robinson', confidence: 0.99, explanation: 'x' }, 'denise r', true);
    expect(r).toEqual({ verdict: 'existing', answerId: 'denise-robinson' });
  });
});

describe('Gemini response parsing', () => {
  it('extracts model text from Interactions steps', () => {
    expect(
      extractText({ steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text: '{"a":1}' }] }] })
    ).toBe('{"a":1}');
  });
  it('parses JSON wrapped in fences or chatter', () => {
    expect(parseJsonLoose('```json\n{"ok":true}\n```')).toEqual({ ok: true });
    expect(parseJsonLoose('Here you go: {"ok": 2} thanks')).toEqual({ ok: 2 });
    expect(() => parseJsonLoose('no json here')).toThrow();
  });
});

describe('Assembling AI-written categories', () => {
  const draft = {
    label: 'Test Label',
    prompt: 'Name a test answer for this category.',
    scope: 'Testing only.',
    sources: ['https://gta.fandom.com/wiki/Test', 'not-a-url'],
    missRevealId: 'h',
    answers: 'abcdefghij'.split('').map((l, i) => ({
      id: l,
      name: `Answer ${l.toUpperCase()}`,
      aliases: i === 1 ? ['answer a'] : [],
      tier: ['familiar', 'fan-pick', 'deep-cut', 'legendary'][i % 4],
      reveal: `Fact ${l}.`,
    })),
  };
  const allValid = { prompt_ok: true, answers: draft.answers.map((a) => ({ id: a.id, valid: true, reveal_ok: true })) };

  it('drops unverified answers, fixes bad reveals, removes colliding aliases, and validates', () => {
    const report = {
      ...allValid,
      answers: allValid.answers.map((a) =>
        a.id === 'c' ? { ...a, valid: false } : a.id === 'd' ? { ...a, reveal_ok: false, better_reveal: 'Corrected fact.' } : a
      ),
    };
    const built = assembleCategory(draft, report, 'series', 'ai-test');
    expect('category' in built).toBe(true);
    if ('category' in built) {
      const ids = built.category.answers.map((a) => a.id);
      expect(ids).not.toContain('c');
      expect(built.category.answers.find((a) => a.id === 'd')!.reveal).toBe('Corrected fact.');
      expect(built.category.answers.find((a) => a.id === 'b')!.aliases).toEqual([]);
      expect(built.category.sources).toEqual(['https://gta.fandom.com/wiki/Test']);
    }
  });

  it('rejects a category whose prompt failed the fact-check or that has too few verified answers', () => {
    expect('error' in assembleCategory(draft, { ...allValid, prompt_ok: false }, 'series', 'x')).toBe(true);
    const fewValid = { ...allValid, answers: allValid.answers.map((a, i) => ({ ...a, valid: i < 5 })) };
    expect('error' in assembleCategory(draft, fewValid, 'series', 'x')).toBe(true);
  });
});

describe('Duplicate detection for AI categories', () => {
  it('flags a category whose answers mostly repeat an existing one', () => {
    const viCast = ALL_CATEGORIES.find((c) => c.id === 'vi-cast')!;
    const copy = { ...viCast, id: 'ai-copy', answers: viCast.answers.slice(0, 6) };
    expect(maxAnswerOverlap(copy, ALL_CATEGORIES).ratio).toBe(1);
    const fresh = { ...viCast, id: 'ai-fresh', answers: [{ id: 'zz', name: 'Nobody Real', aliases: [], tier: 'familiar' as const, reveal: 'x' }] };
    expect(maxAnswerOverlap(fresh, ALL_CATEGORIES).ratio).toBe(0);
  });
});
