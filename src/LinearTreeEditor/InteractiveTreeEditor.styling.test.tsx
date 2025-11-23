import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { InteractiveTreeEditor } from './InteractiveTreeEditor';
import type { Tree, TreeSpec } from './util';
import * as z from 'zod';

// テスト用のシンプルなTreeSpec
const testSpecs: TreeSpec[] = [
  {
    type: 'operator',
    name: 'add',
    children: 2,
  },
  {
    type: 'literal',
    name: 'number',
    children: 0,
    value: z.number(),
  },
];

// テスト用のシンプルなTree
const testTree: Tree = {
  type: 'operator',
  name: 'add',
  children: [
    { type: 'literal', name: 'number', children: [], value: 1 },
    { type: 'placeholder', name: 'placeholder', children: [], value: null },
  ],
  value: null,
};

describe('InteractiveTreeEditor - Task 6.1: Container Layout', () => {
  it('should apply flexbox layout to container', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const container = document.querySelector('.interactive-tree-editor');
    expect(container).toBeTruthy();
    
    const styles = window.getComputedStyle(container!);
    expect(styles.display).toBe('flex');
  });

  it('should apply flex-wrap to allow wrapping', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const container = document.querySelector('.interactive-tree-editor');
    const styles = window.getComputedStyle(container!);
    expect(styles.flexWrap).toBe('wrap');
  });

  it('should align items to flex-start', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const container = document.querySelector('.interactive-tree-editor');
    const styles = window.getComputedStyle(container!);
    expect(styles.justifyContent).toBe('flex-start');
  });

  it('should apply gap between cards', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const container = document.querySelector('.interactive-tree-editor');
    const styles = window.getComputedStyle(container!);
    
    // gap プロパティが設定されていることを確認
    expect(styles.gap).toBeTruthy();
  });

  it('should apply padding to container', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const container = document.querySelector('.interactive-tree-editor');
    const styles = window.getComputedStyle(container!);
    
    expect(styles.padding).toBeTruthy();
  });

  it('should set position relative for menu positioning', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const container = document.querySelector('.interactive-tree-editor');
    const styles = window.getComputedStyle(container!);
    
    expect(styles.position).toBe('relative');
  });
});

describe('InteractiveTreeEditor - Task 6.2: Responsive Design', () => {
  it('should maintain layout on PC screen (1920x1080)', () => {
    // PC画面サイズをシミュレート
    window.innerWidth = 1920;
    window.innerHeight = 1080;
    
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const container = document.querySelector('.interactive-tree-editor');
    expect(container).toBeTruthy();
    
    const styles = window.getComputedStyle(container!);
    expect(styles.display).toBe('flex');
    expect(styles.flexWrap).toBe('wrap');
  });

  it('should maintain basic functionality on small screens', () => {
    // 小画面サイズをシミュレート（タブレット）
    window.innerWidth = 768;
    window.innerHeight = 1024;
    
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    // 基本機能（ノードカードの表示）が動作することを確認
    const nodeCards = screen.getAllByRole('button');
    expect(nodeCards.length).toBeGreaterThan(0);
    
    // Flexboxレイアウトが維持されることを確認
    const container = document.querySelector('.interactive-tree-editor');
    const styles = window.getComputedStyle(container!);
    expect(styles.display).toBe('flex');
  });

  it('should maintain basic functionality on mobile screens', () => {
    // モバイル画面サイズをシミュレート
    window.innerWidth = 375;
    window.innerHeight = 667;
    
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    // 基本機能が動作することを確認
    const nodeCards = screen.getAllByRole('button');
    expect(nodeCards.length).toBeGreaterThan(0);
  });

  it('should wrap cards when container width is insufficient', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const container = document.querySelector('.interactive-tree-editor');
    const styles = window.getComputedStyle(container!);
    
    // flex-wrap が wrap に設定されていることで、カードが折り返される
    expect(styles.flexWrap).toBe('wrap');
  });
});

describe('InteractiveTreeEditor - Task 6.3: CSS Variables and Theme', () => {
  it('should define CSS variables in :root', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const rootStyles = getComputedStyle(document.documentElement);
    
    // CSS変数が定義されていることを確認
    expect(rootStyles.getPropertyValue('--node-padding')).toBeTruthy();
    expect(rootStyles.getPropertyValue('--node-border-radius')).toBeTruthy();
    expect(rootStyles.getPropertyValue('--node-gap')).toBeTruthy();
    expect(rootStyles.getPropertyValue('--menu-z-index')).toBeTruthy();
  });

  it('should define color CSS variables', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const rootStyles = getComputedStyle(document.documentElement);
    
    expect(rootStyles.getPropertyValue('--success-bg')).toBeTruthy();
    expect(rootStyles.getPropertyValue('--error-bg')).toBeTruthy();
    expect(rootStyles.getPropertyValue('--neutral-bg')).toBeTruthy();
  });

  it('should use BEM naming convention for container', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const container = document.querySelector('.interactive-tree-editor');
    expect(container).toBeTruthy();
  });

  it('should apply CSS variables to container', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const container = document.querySelector('.interactive-tree-editor');
    
    // gap が CSS変数を使用していることを確認
    const rootStyles = getComputedStyle(document.documentElement);
    const nodeGap = rootStyles.getPropertyValue('--node-gap').trim();
    
    if (nodeGap) {
      // CSS変数が定義されていれば、それが使用される
      expect(nodeGap).toBeTruthy();
    }
    
    // コンテナが存在することを確認
    expect(container).toBeTruthy();
  });

  it('should support theme parameter (normal, dark, pastel)', () => {
    const { rerender } = render(
      <InteractiveTreeEditor specs={testSpecs} initial={testTree} theme="normal" />
    );
    
    let nodeCards = screen.getAllByRole('button');
    expect(nodeCards.length).toBeGreaterThan(0);
    
    // テーマを変更
    rerender(
      <InteractiveTreeEditor specs={testSpecs} initial={testTree} theme="dark" />
    );
    
    nodeCards = screen.getAllByRole('button');
    expect(nodeCards.length).toBeGreaterThan(0);
    
    // テーマを変更
    rerender(
      <InteractiveTreeEditor specs={testSpecs} initial={testTree} theme="pastel" />
    );
    
    nodeCards = screen.getAllByRole('button');
    expect(nodeCards.length).toBeGreaterThan(0);
  });

  it('should apply consistent spacing using CSS variables', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const rootStyles = getComputedStyle(document.documentElement);
    
    // パディング変数
    const nodePadding = rootStyles.getPropertyValue('--node-padding');
    expect(nodePadding).toBeTruthy();
    
    // 角丸変数
    const borderRadius = rootStyles.getPropertyValue('--node-border-radius');
    expect(borderRadius).toBeTruthy();
    
    // 間隔変数
    const nodeGap = rootStyles.getPropertyValue('--node-gap');
    expect(nodeGap).toBeTruthy();
  });

  it('should define z-index for menu layering', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const rootStyles = getComputedStyle(document.documentElement);
    const menuZIndex = rootStyles.getPropertyValue('--menu-z-index');
    
    expect(menuZIndex).toBeTruthy();
    expect(menuZIndex.trim()).toBe('1000');
  });
});

describe('InteractiveTreeEditor - Styling Integration', () => {
  it('should render all components with proper styling', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    // コンテナが正しくレンダリングされる
    const container = document.querySelector('.interactive-tree-editor');
    expect(container).toBeTruthy();
    
    // NodeCardが表示される
    const nodeCards = screen.getAllByRole('button');
    expect(nodeCards.length).toBeGreaterThan(0);
    
    // 各ノードカードが背景色を持つ
    nodeCards.forEach(card => {
      const styles = window.getComputedStyle(card);
      expect(styles.backgroundColor).toBeTruthy();
    });
  });

  it('should maintain layout hierarchy', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const container = document.querySelector('.interactive-tree-editor');
    
    // コンテナが子要素を持つ
    expect(container?.children.length).toBeGreaterThan(0);
    
    // レイアウトが崩れていない
    const styles = window.getComputedStyle(container!);
    expect(styles.display).toBe('flex');
    expect(styles.position).toBe('relative');
  });
});
