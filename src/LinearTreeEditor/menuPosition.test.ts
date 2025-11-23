import { describe, it, expect, beforeEach } from 'vitest';
import { calculateMenuPosition } from './InteractiveTreeEditor';
import type { ViewportInfo } from './InteractiveTreeEditor';

// タスク2.1: メニュー位置計算関数のテスト

describe('calculateMenuPosition', () => {
  let mockCardElement: HTMLElement;
  let viewportInfo: ViewportInfo;

  beforeEach(() => {
    // モックのカード要素を作成
    mockCardElement = document.createElement('div');
    
    // デフォルトのビューポート情報
    viewportInfo = {
      width: 1024,
      height: 768,
      scrollX: 0,
      scrollY: 0,
    };
  });

  describe('デフォルト位置計算（カード下部、左端揃え）', () => {
    it('should place menu below card aligned to left edge', () => {
      // カード要素のBoundingClientRectをモック
      mockCardElement.getBoundingClientRect = () => ({
        top: 100,
        bottom: 140,
        left: 50,
        right: 200,
        width: 150,
        height: 40,
        x: 50,
        y: 100,
        toJSON: () => ({}),
      });

      const menuDimensions = { width: 120, height: 100 };
      
      // この関数は実装後にインポートされる
      const result = calculateMenuPosition(mockCardElement, menuDimensions, viewportInfo);

      expect(result.top).toBe(140); // cardRect.bottom + scrollY (140 + 0)
      expect(result.left).toBe(50); // cardRect.left + scrollX (50 + 0)
      expect(result.placement).toBe('below');
    });

    it('should account for scroll position', () => {
      mockCardElement.getBoundingClientRect = () => ({
        top: 100,
        bottom: 140,
        left: 50,
        right: 200,
        width: 150,
        height: 40,
        x: 50,
        y: 100,
        toJSON: () => ({}),
      });

      viewportInfo.scrollX = 100;
      viewportInfo.scrollY = 200;

      const menuDimensions = { width: 120, height: 100 };
      const result = calculateMenuPosition(mockCardElement, menuDimensions, viewportInfo);

      expect(result.top).toBe(340); // 140 + 200
      expect(result.left).toBe(150); // 50 + 100
      expect(result.placement).toBe('below');
    });
  });

  describe('ビューポート下端チェックとフォールバック配置', () => {
    it('should place menu above card when it exceeds viewport bottom', () => {
      mockCardElement.getBoundingClientRect = () => ({
        top: 650,
        bottom: 690,
        left: 50,
        right: 200,
        width: 150,
        height: 40,
        x: 50,
        y: 650,
        toJSON: () => ({}),
      });

      const menuDimensions = { width: 120, height: 100 };
      const result = calculateMenuPosition(mockCardElement, menuDimensions, viewportInfo);

      // top + menuHeight (690 + 100 = 790) > scrollY + viewportHeight (0 + 768)
      // なので上部に配置: cardRect.top + scrollY - menuHeight
      expect(result.top).toBe(550); // 650 + 0 - 100
      expect(result.placement).toBe('above');
    });

    it('should place menu below card when there is enough space', () => {
      mockCardElement.getBoundingClientRect = () => ({
        top: 100,
        bottom: 140,
        left: 50,
        right: 200,
        width: 150,
        height: 40,
        x: 50,
        y: 100,
        toJSON: () => ({}),
      });

      const menuDimensions = { width: 120, height: 100 };
      const result = calculateMenuPosition(mockCardElement, menuDimensions, viewportInfo);

      // top + menuHeight (140 + 100 = 240) <= scrollY + viewportHeight (0 + 768)
      expect(result.placement).toBe('below');
    });
  });

  describe('ビューポート右端チェックと水平位置調整', () => {
    it('should adjust left position when menu exceeds viewport right edge', () => {
      mockCardElement.getBoundingClientRect = () => ({
        top: 100,
        bottom: 140,
        left: 950,
        right: 1100,
        width: 150,
        height: 40,
        x: 950,
        y: 100,
        toJSON: () => ({}),
      });

      const menuDimensions = { width: 120, height: 100 };
      const result = calculateMenuPosition(mockCardElement, menuDimensions, viewportInfo);

      // left + menuWidth (950 + 120 = 1070) > scrollX + viewportWidth (0 + 1024)
      // なので調整: scrollX + viewportWidth - menuWidth
      expect(result.left).toBe(904); // 0 + 1024 - 120
    });

    it('should not adjust left position when menu fits within viewport', () => {
      mockCardElement.getBoundingClientRect = () => ({
        top: 100,
        bottom: 140,
        left: 50,
        right: 200,
        width: 150,
        height: 40,
        x: 50,
        y: 100,
        toJSON: () => ({}),
      });

      const menuDimensions = { width: 120, height: 100 };
      const result = calculateMenuPosition(mockCardElement, menuDimensions, viewportInfo);

      // left + menuWidth (50 + 120 = 170) <= scrollX + viewportWidth (0 + 1024)
      expect(result.left).toBe(50);
    });
  });

  describe('エッジケース', () => {
    it('should handle zero menu dimensions by using defaults', () => {
      mockCardElement.getBoundingClientRect = () => ({
        top: 100,
        bottom: 140,
        left: 50,
        right: 200,
        width: 150,
        height: 40,
        x: 50,
        y: 100,
        toJSON: () => ({}),
      });

      const menuDimensions = { width: 0, height: 0 };
      const result = calculateMenuPosition(mockCardElement, menuDimensions, viewportInfo);

      // デフォルト値を使用: width: 120, height: 120
      expect(result).toBeDefined();
      expect(result.placement).toBe('below');
    });

    it('should handle negative menu dimensions by using defaults', () => {
      mockCardElement.getBoundingClientRect = () => ({
        top: 100,
        bottom: 140,
        left: 50,
        right: 200,
        width: 150,
        height: 40,
        x: 50,
        y: 100,
        toJSON: () => ({}),
      });

      const menuDimensions = { width: -10, height: -20 };
      const result = calculateMenuPosition(mockCardElement, menuDimensions, viewportInfo);

      expect(result).toBeDefined();
      expect(result.placement).toBe('below');
    });
  });

  describe('複合シナリオ', () => {
    it('should place menu above and adjust left when both constraints apply', () => {
      mockCardElement.getBoundingClientRect = () => ({
        top: 650,
        bottom: 690,
        left: 950,
        right: 1100,
        width: 150,
        height: 40,
        x: 950,
        y: 650,
        toJSON: () => ({}),
      });

      const menuDimensions = { width: 120, height: 100 };
      const result = calculateMenuPosition(mockCardElement, menuDimensions, viewportInfo);

      expect(result.top).toBe(550); // above placement
      expect(result.left).toBe(904); // adjusted for right edge
      expect(result.placement).toBe('above');
    });
  });

  describe('レスポンシブ対応', () => {
    it('limits menu width to 90% on narrow viewports (< 480px)', () => {
      mockCardElement.getBoundingClientRect = () => ({
        top: 100,
        bottom: 130,
        left: 10,
        right: 110,
        width: 100,
        height: 30,
        x: 10,
        y: 100,
        toJSON: () => ({}),
      });

      const menuDimensions = { width: 250, height: 120 };
      const narrowViewport: ViewportInfo = {
        width: 400, // < 480px
        height: 800,
        scrollX: 0,
        scrollY: 0,
      };

      const result = calculateMenuPosition(mockCardElement, menuDimensions, narrowViewport);

      // Menu width should be limited to 90% of 400px = 360px
      // With original left=10, menu would fit, so left should stay at 10
      expect(result.left).toBe(10);
      expect(result.top).toBe(130);
      expect(result.placement).toBe('below');
    });

    it('adjusts position when responsive width causes overflow', () => {
      mockCardElement.getBoundingClientRect = () => ({
        top: 100,
        bottom: 130,
        left: 350,
        right: 450,
        width: 100,
        height: 30,
        x: 350,
        y: 100,
        toJSON: () => ({}),
      });

      const menuDimensions = { width: 300, height: 120 };
      const narrowViewport: ViewportInfo = {
        width: 450, // < 480px
        height: 800,
        scrollX: 0,
        scrollY: 0,
      };

      const result = calculateMenuPosition(mockCardElement, menuDimensions, narrowViewport);

      // Menu width 300px is less than 90% limit (405px), so stays at 300px
      // left=350 + 300 = 650 > 450, so should adjust to 450 - 300 = 150
      expect(result.left).toBe(150);
      expect(result.left + menuDimensions.width).toBeLessThanOrEqual(narrowViewport.width);
    });

    it('applies responsive width limit when menu exceeds 90%', () => {
      mockCardElement.getBoundingClientRect = () => ({
        top: 100,
        bottom: 130,
        left: 10,
        right: 110,
        width: 100,
        height: 30,
        x: 10,
        y: 100,
        toJSON: () => ({}),
      });

      const menuDimensions = { width: 500, height: 120 }; // Exceeds 90% of 450px
      const narrowViewport: ViewportInfo = {
        width: 450, // < 480px
        height: 800,
        scrollX: 0,
        scrollY: 0,
      };

      const result = calculateMenuPosition(mockCardElement, menuDimensions, narrowViewport);

      // Menu width should be limited to 405px (90% of 450px)
      // With left=10, 10 + 405 = 415 < 450, should fit
      const maxWidth = narrowViewport.width * 0.9;
      expect(result.left + maxWidth).toBeLessThanOrEqual(narrowViewport.width);
      expect(result.left).toBe(10); // Should stay at card position
    });

    it('limits menu width on medium viewports (< 768px)', () => {
      mockCardElement.getBoundingClientRect = () => ({
        top: 100,
        bottom: 130,
        left: 50,
        right: 200,
        width: 150,
        height: 30,
        x: 50,
        y: 100,
        toJSON: () => ({}),
      });

      const menuDimensions = { width: 500, height: 120 };
      const mediumViewport: ViewportInfo = {
        width: 600, // < 768px
        height: 800,
        scrollX: 0,
        scrollY: 0,
      };

      const result = calculateMenuPosition(mockCardElement, menuDimensions, mediumViewport);

      // Menu width limited to 540px (90% of 600px)
      // left=50 + 540 = 590 <= 600, should fit
      const maxMenuWidth = mediumViewport.width * 0.9;
      expect(result.left + maxMenuWidth).toBeLessThanOrEqual(mediumViewport.width);
    });

    it('does not apply responsive limits on wide viewports (>= 768px)', () => {
      mockCardElement.getBoundingClientRect = () => ({
        top: 100,
        bottom: 130,
        left: 10,
        right: 110,
        width: 100,
        height: 30,
        x: 10,
        y: 100,
        toJSON: () => ({}),
      });

      const menuDimensions = { width: 250, height: 120 };
      const wideViewport: ViewportInfo = {
        width: 800, // >= 768px
        height: 800,
        scrollX: 0,
        scrollY: 0,
      };

      const result = calculateMenuPosition(mockCardElement, menuDimensions, wideViewport);

      // No responsive limit applied, uses original position
      expect(result.left).toBe(10);
      expect(result.top).toBe(130);
      expect(result.placement).toBe('below');
    });
  });
});
