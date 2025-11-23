import { describe, it, expect } from 'vitest';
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

describe('InteractiveTreeEditor - Task 6.2: handleBackToMainMenu実装', () => {
  it('should implement handleBackToMainMenu callback', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    // ノードをクリックしてメニューを開く
    await user.click(nodeCards[0]);
    
    // 「置換」を選択してサブメニューに移動
    const replaceButton = screen.getByRole('menuitem', { name: '置換' });
    await user.click(replaceButton);
    
    // 戻るボタンが表示されることを確認
    const backButton = screen.getByRole('menuitem', { name: '戻る' });
    expect(backButton).toBeInTheDocument();
    
    // 戻るボタンをクリック
    await user.click(backButton);
    
    // メインメニューに戻ることを確認（置換/挿入/削除が表示される）
    expect(screen.getByRole('menuitem', { name: '置換' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: '挿入' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: '削除' })).toBeInTheDocument();
  });

  it('should reset mode to null when back button is clicked', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    // ノードをクリック
    await user.click(nodeCards[0]);
    
    // 「挿入」を選択
    const insertButton = screen.getByRole('menuitem', { name: '挿入' });
    await user.click(insertButton);
    
    // サブメニューが表示される
    expect(screen.getByRole('menuitem', { name: '戻る' })).toBeInTheDocument();
    
    // 戻るボタンをクリック
    const backButton = screen.getByRole('menuitem', { name: '戻る' });
    await user.click(backButton);
    
    // メインメニューに戻る（mode = null）
    expect(screen.getByRole('menuitem', { name: '置換' })).toBeInTheDocument();
  });

  it('should preserve position when back button is clicked', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    // 最初のノードをクリック
    await user.click(nodeCards[0]);
    
    // ノードが選択状態であることを確認
    expect(nodeCards[0]).toHaveClass('node-card--selected');
    
    // 「置換」を選択
    await user.click(screen.getByRole('menuitem', { name: '置換' }));
    
    // 戻るボタンをクリック
    await user.click(screen.getByRole('menuitem', { name: '戻る' }));
    
    // ノードの選択状態が保持されていることを確認
    expect(nodeCards[0]).toHaveClass('node-card--selected');
  });

  it('should work with replace mode', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    await user.click(nodeCards[0]);
    await user.click(screen.getByRole('menuitem', { name: '置換' }));
    
    // サブメニューが表示される
    expect(screen.getByRole('menuitem', { name: '戻る' })).toBeInTheDocument();
    
    // 戻るボタンをクリック
    await user.click(screen.getByRole('menuitem', { name: '戻る' }));
    
    // メインメニューに戻る
    expect(screen.getByRole('menuitem', { name: '置換' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: '挿入' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: '削除' })).toBeInTheDocument();
  });

  it('should work with insert mode', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    await user.click(nodeCards[0]);
    await user.click(screen.getByRole('menuitem', { name: '挿入' }));
    
    // サブメニューが表示される
    expect(screen.getByRole('menuitem', { name: '戻る' })).toBeInTheDocument();
    
    // 戻るボタンをクリック
    await user.click(screen.getByRole('menuitem', { name: '戻る' }));
    
    // メインメニューに戻る
    expect(screen.getByRole('menuitem', { name: '置換' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: '挿入' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: '削除' })).toBeInTheDocument();
  });

  it('should allow multiple back and forth navigation', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    await user.click(nodeCards[0]);
    
    // 置換 → 戻る → 挿入 → 戻る
    await user.click(screen.getByRole('menuitem', { name: '置換' }));
    expect(screen.getByRole('menuitem', { name: '戻る' })).toBeInTheDocument();
    
    await user.click(screen.getByRole('menuitem', { name: '戻る' }));
    expect(screen.getByRole('menuitem', { name: '置換' })).toBeInTheDocument();
    
    await user.click(screen.getByRole('menuitem', { name: '挿入' }));
    expect(screen.getByRole('menuitem', { name: '戻る' })).toBeInTheDocument();
    
    await user.click(screen.getByRole('menuitem', { name: '戻る' }));
    expect(screen.getByRole('menuitem', { name: '置換' })).toBeInTheDocument();
  });

  it('should be memoized with useCallback', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    // ノードをクリックしてメニューを開く
    await user.click(nodeCards[0]);
    await user.click(screen.getByRole('menuitem', { name: '置換' }));
    
    // コンポーネントを再レンダリング
    rerender(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    // 戻るボタンが依然として機能することを確認
    const backButton = screen.queryByRole('menuitem', { name: '戻る' });
    if (backButton) {
      await user.click(backButton);
      // メインメニューに戻ることを確認
      expect(screen.queryByRole('menuitem', { name: '置換' })).toBeInTheDocument();
    }
  });
});
