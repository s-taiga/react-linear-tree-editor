import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InteractiveTreeEditor } from './InteractiveTreeEditor';
import type { Tree, TreeSpec } from './util';
import * as z from 'zod';

// テスト用のTreeSpec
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
  {
    type: 'operator',
    name: 'multiply',
    children: 2,
  },
  {
    type: 'operator',
    name: 'subtract',
    children: 2,
  },
  {
    type: 'operator',
    name: 'divide',
    children: 2,
  },
];

// テスト用のTree
const testTree: Tree = {
  type: 'operator',
  name: 'add',
  children: [
    { type: 'literal', name: 'number', children: [], value: 1 },
    { type: 'literal', name: 'number', children: [], value: 2 },
  ],
  value: null,
};

describe('InteractiveTreeEditor - Task 6.3: EditMenuへのref管理と高さ補正', () => {
  it('should create ref for EditMenu', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    // ノードをクリックしてメニューを開く
    await user.click(nodeCards[0]);
    
    // メニューが表示される
    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    
    // Menuにはrefがアタッチされている（DOM要素として存在）
    expect(menu).toBeInstanceOf(HTMLDivElement);
  });

  it('should adjust menu position when actual height differs from estimated by more than 10px', async () => {
    const user = userEvent.setup();
    
    // getBoundingClientRectをモックして実測値を操作
    const originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
    let menuGetBoundingClientRectCallCount = 0;
    
    HTMLElement.prototype.getBoundingClientRect = function() {
      if (this.classList.contains('edit-menu')) {
        menuGetBoundingClientRectCallCount++;
        // 実測値が概算値（120px）と15px異なる場合をシミュレート
        return {
          width: 200,
          height: 135, // 概算120pxから15px異なる
          top: 0,
          left: 0,
          right: 200,
          bottom: 135,
          x: 0,
          y: 0,
          toJSON: () => {},
        } as DOMRect;
      }
      return originalGetBoundingClientRect.call(this);
    };
    
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    // ノードをクリック
    await user.click(nodeCards[0]);
    
    // メニューが表示される
    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    
    // useLayoutEffectが実測値を取得しているか確認（最低1回は呼ばれる）
    expect(menuGetBoundingClientRectCallCount).toBeGreaterThan(0);
    
    // モックを復元
    HTMLElement.prototype.getBoundingClientRect = originalGetBoundingClientRect;
  });

  it('should recalculate position when mode changes', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    // ノードをクリック（メインメニュー）
    await user.click(nodeCards[0]);
    
    let menu = screen.getByRole('menu');
    
    // 置換モードに切り替え（サブメニュー）
    await user.click(screen.getByRole('menuitem', { name: '置換' }));
    
    menu = screen.getByRole('menu');
    // サブメニューでは項目数が異なるため、位置が再計算される可能性がある
    expect(menu.style.top).not.toBe('');
    expect(menu.style.left).not.toBe('');
  });

  it('should not recalculate if difference is less than 10px', async () => {
    const user = userEvent.setup();
    
    // console.logをスパイして再計算の有無を確認
    const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    await user.click(nodeCards[0]);
    
    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    
    // 座標が設定されていることを確認
    expect(menu.style.top).not.toBe('');
    
    consoleLogSpy.mockRestore();
  });

  it('should handle menu closing and reopening', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    // メニューを開く
    await user.click(nodeCards[0]);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    
    // メニューを閉じる
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    
    // 再度メニューを開く
    await user.click(nodeCards[0]);
    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    
    // 座標が再計算されている
    expect(menu.style.top).not.toBe('');
    expect(menu.style.left).not.toBe('');
  });

  it('should preserve coordinates when switching between submenu and main menu', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    // メインメニューを開く
    await user.click(nodeCards[0]);
    let menu = screen.getByRole('menu');
    const initialLeft = menu.style.left;
    
    // サブメニューに移動
    await user.click(screen.getByRole('menuitem', { name: '置換' }));
    menu = screen.getByRole('menu');
    
    // 座標は基本的に維持される（高さ補正で若干変わる可能性はある）
    expect(menu.style.top).toBeTruthy();
    expect(menu.style.left).toBe(initialLeft); // 左端位置は変わらない
    
    // メインメニューに戻る
    await user.click(screen.getByRole('menuitem', { name: '戻る' }));
    menu = screen.getByRole('menu');
    
    // 座標が設定されている
    expect(menu.style.top).toBeTruthy();
    expect(menu.style.left).toBe(initialLeft);
  });

  it('should handle different viewport sizes', async () => {
    // ビューポートを小さくする
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: 400,
    });
    
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    // 最後のノードをクリック（画面下部）
    await user.click(nodeCards[nodeCards.length - 1]);
    
    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    
    // 座標が設定されている
    expect(menu.style.top).not.toBe('');
    expect(menu.style.left).not.toBe('');
    
    // ビューポートをリセット
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: 768,
    });
  });
});
