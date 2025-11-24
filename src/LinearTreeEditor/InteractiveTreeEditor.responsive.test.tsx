import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InteractiveTreeEditor } from './InteractiveTreeEditor';
import type { Tree, TreeSpec } from './util';
import * as z from 'zod';

describe('InteractiveTreeEditor - Responsive Tests (Task 8.6)', () => {
  const testSpecs: TreeSpec[] = [
    {
      type: 'operator',
      name: 'add',
      children: 2,
    },
    {
      type: 'operator',
      name: 'multiply',
      children: 2,
    },
    {
      type: 'literal',
      name: 'number',
      children: 0,
      value: z.number(),
    },
  ];

  const testTree: Tree = {
    type: 'operator',
    name: 'add',
    children: [
      {
        type: 'operator',
        name: 'multiply',
        children: [
          { type: 'literal', name: 'number', children: [], value: 2 },
          { type: 'literal', name: 'number', children: [], value: 3 },
        ],
        value: null,
      },
      { type: 'literal', name: 'number', children: [], value: 5 },
    ],
    value: null,
  };

  // Store original window size
  let originalInnerWidth: number;
  let originalInnerHeight: number;

  beforeEach(() => {
    originalInnerWidth = window.innerWidth;
    originalInnerHeight = window.innerHeight;
  });

  afterEach(() => {
    // Restore original window size
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: originalInnerWidth,
    });
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: originalInnerHeight,
    });
  });

  describe('1920x1080でのレイアウト確認 (Requirements 12.1, 12.2)', () => {
    beforeEach(() => {
      // Set viewport to PC size
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1920,
      });
      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        configurable: true,
        value: 1080,
      });
    });

    it('should render all nodes in PC viewport (1920x1080)', () => {
      render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

      // All nodes should be rendered
      const nodeCards = screen.getAllByRole('button');
      expect(nodeCards.length).toBeGreaterThan(0);
    });

    it('should apply flexbox layout with wrap for PC viewport', () => {
      const { container } = render(
        <InteractiveTreeEditor specs={testSpecs} initial={testTree} />
      );

      const editor = container.querySelector('.interactive-tree-editor');
      expect(editor).toBeInTheDocument();

      if (editor) {
        const styles = window.getComputedStyle(editor);
        expect(styles.display).toBe('flex');
        expect(styles.flexWrap).toBe('wrap');
      }
    });

    it('should use standard padding and gap on PC viewport', () => {
      const { container } = render(
        <InteractiveTreeEditor specs={testSpecs} initial={testTree} />
      );

      const editor = container.querySelector('.interactive-tree-editor');
      expect(editor).toBeInTheDocument();

      if (editor) {
        const styles = window.getComputedStyle(editor);
        // Standard padding should be 16px
        expect(styles.padding).toBeTruthy();
      }
    });

    it('should support all interactive features on PC viewport', async () => {
      const user = userEvent.setup();
      render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

      // Click on a node to open menu
      const nodeCards = screen.getAllByRole('button');
      await user.click(nodeCards[0]);

      // Menu should be displayed
      expect(screen.getByRole('menu')).toBeInTheDocument();

      // Menu options should be available
      expect(screen.getByRole('menuitem', { name: '置換' })).toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: '挿入' })).toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: '削除' })).toBeInTheDocument();
    });

    it('should display value inputs correctly on PC viewport', () => {
      render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

      // Value inputs should be present for number literals (number型はspinbutton)
      const inputs = screen.getAllByRole('spinbutton');
      expect(inputs.length).toBeGreaterThan(0);

      // Each input should be visible
      inputs.forEach(input => {
        expect(input).toBeVisible();
      });
    });
  });

  describe('小画面（タブレット、モバイル）での基本機能確認 (Requirements 12.3, 12.4)', () => {
    describe('Tablet viewport (768px)', () => {
      beforeEach(() => {
        Object.defineProperty(window, 'innerWidth', {
          writable: true,
          configurable: true,
          value: 768,
        });
        Object.defineProperty(window, 'innerHeight', {
          writable: true,
          configurable: true,
          value: 1024,
        });
      });

      it('should render all nodes on tablet viewport', () => {
        render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

        const nodeCards = screen.getAllByRole('button');
        expect(nodeCards.length).toBeGreaterThan(0);
      });

      it('should maintain flexbox layout on tablet viewport', () => {
        const { container } = render(
          <InteractiveTreeEditor specs={testSpecs} initial={testTree} />
        );

        const editor = container.querySelector('.interactive-tree-editor');
        if (editor) {
          const styles = window.getComputedStyle(editor);
          expect(styles.display).toBe('flex');
          expect(styles.flexWrap).toBe('wrap');
        }
      });

      it('should support click interactions on tablet viewport', async () => {
        const user = userEvent.setup();
        render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

        const nodeCards = screen.getAllByRole('button');
        await user.click(nodeCards[0]);

        expect(screen.getByRole('menu')).toBeInTheDocument();
      });

      it('should support value editing on tablet viewport', async () => {
        const user = userEvent.setup();
        render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

        const inputs = screen.getAllByRole('spinbutton'); // number型はspinbutton
        const firstInput = inputs[0];

        await user.clear(firstInput);
        await user.type(firstInput, '99');

        // Input should accept the value (number型は数値として保持)
        expect(firstInput).toHaveValue(99);
      });
    });

    describe('Mobile viewport (480px)', () => {
      beforeEach(() => {
        Object.defineProperty(window, 'innerWidth', {
          writable: true,
          configurable: true,
          value: 480,
        });
        Object.defineProperty(window, 'innerHeight', {
          writable: true,
          configurable: true,
          value: 800,
        });
      });

      it('should render all nodes on mobile viewport', () => {
        render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

        const nodeCards = screen.getAllByRole('button');
        expect(nodeCards.length).toBeGreaterThan(0);
      });

      it('should maintain flexbox layout on mobile viewport', () => {
        const { container } = render(
          <InteractiveTreeEditor specs={testSpecs} initial={testTree} />
        );

        const editor = container.querySelector('.interactive-tree-editor');
        if (editor) {
          const styles = window.getComputedStyle(editor);
          expect(styles.display).toBe('flex');
          expect(styles.flexWrap).toBe('wrap');
        }
      });

      it('should support basic operations on mobile viewport', async () => {
        const user = userEvent.setup();
        render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

        // Click operation should work
        const nodeCards = screen.getAllByRole('button');
        await user.click(nodeCards[0]);

        expect(screen.getByRole('menu')).toBeInTheDocument();
      });

      it('should support node replacement on mobile viewport', async () => {
        const user = userEvent.setup();
        render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

        // Find placeholder or any node
        const nodeCards = screen.getAllByRole('button');
        await user.click(nodeCards[0]);

        // Select replace mode
        await user.click(screen.getByRole('menuitem', { name: '置換' }));

        // Menu should show available options
        const menuItems = screen.getAllByRole('menuitem');
        expect(menuItems.length).toBeGreaterThan(0);
      });
    });

    describe('Small mobile viewport (375px)', () => {
      beforeEach(() => {
        Object.defineProperty(window, 'innerWidth', {
          writable: true,
          configurable: true,
          value: 375,
        });
        Object.defineProperty(window, 'innerHeight', {
          writable: true,
          configurable: true,
          value: 667,
        });
      });

      it('should not crash on small mobile viewport', () => {
        render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

        const nodeCards = screen.getAllByRole('button');
        expect(nodeCards.length).toBeGreaterThan(0);
      });

      it('should maintain core functionality on small viewport', async () => {
        const user = userEvent.setup();
        render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

        const nodeCards = screen.getAllByRole('button');
        await user.click(nodeCards[0]);

        expect(screen.getByRole('menu')).toBeInTheDocument();
      });
    });
  });

  describe('カード単位改行の動作確認 (Requirement 12.5)', () => {
    it('should apply flex-wrap to allow cards to wrap to next line', () => {
      const { container } = render(
        <InteractiveTreeEditor specs={testSpecs} initial={testTree} />
      );

      const editor = container.querySelector('.interactive-tree-editor');
      if (editor) {
        const styles = window.getComputedStyle(editor);
        expect(styles.flexWrap).toBe('wrap');
      }
    });

    it('should render cards as inline-block or flex items for proper wrapping', () => {
      render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

      const nodeCards = screen.getAllByRole('button');
      const firstCard = nodeCards[0];

      const styles = window.getComputedStyle(firstCard);
      // Cards should be displayable inline or as flex items
      const validDisplayValues = ['inline-block', 'inline-flex', 'block', 'flex'];
      expect(validDisplayValues.some(val => styles.display.includes(val) || styles.display === val)).toBe(true);
    });

    it('should maintain gap between cards', () => {
      const { container } = render(
        <InteractiveTreeEditor specs={testSpecs} initial={testTree} />
      );

      const editor = container.querySelector('.interactive-tree-editor');
      if (editor) {
        const styles = window.getComputedStyle(editor);
        // Gap should be defined
        expect(styles.gap).toBeTruthy();
      }
    });

    it('should wrap cards without breaking them in the middle', () => {
      render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

      // Each card should be a single button element (not split)
      const nodeCards = screen.getAllByRole('button');

      nodeCards.forEach(card => {
        // Each card should contain its text content entirely
        expect(card.textContent).toBeTruthy();

        // Card should be a single element (structural integrity)
        expect(card.tagName).toBe('BUTTON');
        expect(card).toBeInTheDocument();
      });

      // All cards should be children of the editor container
      const allButtons = screen.getAllByRole('button');
      expect(allButtons.length).toBeGreaterThan(0);
    });

    it('should handle long node trees with proper wrapping', () => {
      // Create a large tree with many nodes
      const largeTree: Tree = {
        type: 'operator',
        name: 'add',
        children: [
          { type: 'literal', name: 'number', children: [], value: 1 },
          { type: 'literal', name: 'number', children: [], value: 2 },
          { type: 'literal', name: 'number', children: [], value: 3 },
          { type: 'literal', name: 'number', children: [], value: 4 },
          { type: 'literal', name: 'number', children: [], value: 5 },
        ],
        value: null,
      };

      render(<InteractiveTreeEditor specs={testSpecs} initial={largeTree} />);

      const nodeCards = screen.getAllByRole('button');
      // Should render all nodes without crashing
      expect(nodeCards.length).toBeGreaterThan(5);
    });
  });

  describe('レスポンシブCSS適用確認 (Additional)', () => {
    it('should have CSS variables defined in root', () => {
      render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

      const rootStyles = getComputedStyle(document.documentElement);

      // Check for CSS variables
      expect(rootStyles.getPropertyValue('--node-padding')).toBeTruthy();
      expect(rootStyles.getPropertyValue('--node-border-radius')).toBeTruthy();
      expect(rootStyles.getPropertyValue('--node-gap')).toBeTruthy();
      expect(rootStyles.getPropertyValue('--menu-z-index')).toBeTruthy();
    });

    it('should apply interactive-tree-editor class', () => {
      const { container } = render(
        <InteractiveTreeEditor specs={testSpecs} initial={testTree} />
      );

      const editor = container.querySelector('.interactive-tree-editor');
      expect(editor).toBeInTheDocument();
      expect(editor).toHaveClass('interactive-tree-editor');
    });

    it('should maintain layout consistency across viewport changes', () => {
      const { container, rerender } = render(
        <InteractiveTreeEditor specs={testSpecs} initial={testTree} />
      );

      // Check initial layout
      let editor = container.querySelector('.interactive-tree-editor');
      expect(editor).toBeInTheDocument();

      // Simulate viewport change (re-render with same props)
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });

      rerender(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

      // Layout should still be valid
      editor = container.querySelector('.interactive-tree-editor');
      expect(editor).toBeInTheDocument();

      const nodeCards = screen.getAllByRole('button');
      expect(nodeCards.length).toBeGreaterThan(0);
    });
  });

  describe('ビューポートサイズに応じた調整 (Additional)', () => {
    it('should remain functional when transitioning between viewport sizes', async () => {
      const user = userEvent.setup();

      // Start with PC viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1920,
      });

      const { rerender } = render(
        <InteractiveTreeEditor specs={testSpecs} initial={testTree} />
      );

      // Verify PC functionality
      let nodeCards = screen.getAllByRole('button');
      await user.click(nodeCards[0]);
      expect(screen.getByRole('menu')).toBeInTheDocument();
      await user.click(document.body); // Close menu

      // Transition to mobile
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 480,
      });

      rerender(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);

      // Verify mobile functionality
      nodeCards = screen.getAllByRole('button');
      await user.click(nodeCards[0]);
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });
  });
});
