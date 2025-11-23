import { describe, it, expect } from 'vitest';
import { estimateMenuHeight } from './InteractiveTreeEditor';
import type { TreeSpec } from './util';

describe('estimateMenuHeight', () => {
  describe('メインメニュー', () => {
    it('returns 120px for main menu (mode is null)', () => {
      const result = estimateMenuHeight(null, []);
      expect(result).toBe(120);
    });

    it('returns 120px for main menu regardless of specs array', () => {
      const specs: TreeSpec[] = [
        { type: 'text', name: 'Text', children: 0 },
        { type: 'number', name: 'Number', children: 0 },
      ];
      const result = estimateMenuHeight(null, specs);
      expect(result).toBe(120);
    });
  });

  describe('サブメニュー', () => {
    it('returns 40px for submenu with no specs (back button only)', () => {
      const result = estimateMenuHeight('replace', []);
      expect(result).toBe(40); // 40px (back button)
    });

    it('returns correct height for submenu with 1 spec', () => {
      const specs: TreeSpec[] = [
        { type: 'text', name: 'Text', children: 0 },
      ];
      const result = estimateMenuHeight('replace', specs);
      expect(result).toBe(80); // 40px (back) + 1 * 40px = 80px
    });

    it('returns correct height for submenu with 3 specs', () => {
      const specs: TreeSpec[] = [
        { type: 'text', name: 'Text', children: 0 },
        { type: 'number', name: 'Number', children: 0 },
        { type: 'list', name: 'List', children: 1 },
      ];
      const result = estimateMenuHeight('replace', specs);
      expect(result).toBe(160); // 40px (back) + 3 * 40px = 160px
    });

    it('returns correct height for submenu with 5 specs', () => {
      const specs: TreeSpec[] = [
        { type: 'text', name: 'Text 1', children: 0 },
        { type: 'text', name: 'Text 2', children: 0 },
        { type: 'number', name: 'Number', children: 0 },
        { type: 'list', name: 'List', children: 1 },
        { type: 'object', name: 'Object', children: 0 },
      ];
      const result = estimateMenuHeight('replace', specs);
      expect(result).toBe(240); // 40px (back) + 5 * 40px = 240px
    });

    it('works for insert mode', () => {
      const specs: TreeSpec[] = [
        { type: 'text', name: 'Text', children: 0 },
        { type: 'number', name: 'Number', children: 0 },
      ];
      const result = estimateMenuHeight('insert', specs);
      expect(result).toBe(120); // 40px (back) + 2 * 40px = 120px
    });
  });

  describe('エッジケース', () => {
    it('handles empty specs array for submenu', () => {
      const result = estimateMenuHeight('replace', []);
      expect(result).toBe(40);
    });

    it('handles large number of specs', () => {
      const specs: TreeSpec[] = Array(20).fill(null).map(() => ({ 
        type: 'text', 
        name: 'Item', 
        children: 0 
      }));
      const result = estimateMenuHeight('insert', specs);
      expect(result).toBe(840); // 40px (back) + 20 * 40px = 840px
    });
  });
});
