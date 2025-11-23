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

describe('InteractiveTreeEditor - Task 6.4: EditMenuへのprops渡し', () => {
  it('should pass coordinates prop to EditMenu', async () => {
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
    
    // coordinatesプロパティに基づいてスタイルが設定されている
    expect(menu.style.top).not.toBe('');
    expect(menu.style.left).not.toBe('');
  });

  it('should pass onBackToMainMenu prop to EditMenu', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    // ノードをクリック
    await user.click(nodeCards[0]);
    
    // 置換モードに切り替え
    await user.click(screen.getByRole('menuitem', { name: '置換' }));
    
    // 戻るボタンが存在する
    const backButton = screen.getByRole('menuitem', { name: '戻る' });
    expect(backButton).toBeInTheDocument();
    
    // 戻るボタンをクリック
    await user.click(backButton);
    
    // メインメニューに戻る（モード選択項目が表示される）
    expect(screen.getByRole('menuitem', { name: '置換' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: '挿入' })).toBeInTheDocument();
  });

  it('should maintain existing props (isOpen, position, mode, availableSpecs)', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    // メニューが閉じている状態
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    
    // ノードをクリック（isOpen=true, position設定, mode=null）
    await user.click(nodeCards[0]);
    
    // メニューが開く
    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    
    // メインメニュー項目が表示される（availableSpecsが渡されている）
    expect(screen.getByRole('menuitem', { name: '置換' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: '挿入' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: '削除' })).toBeInTheDocument();
  });

  it('should pass onModeSelect callback to EditMenu', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    await user.click(nodeCards[0]);
    
    // 置換モードを選択
    await user.click(screen.getByRole('menuitem', { name: '置換' }));
    
    // サブメニューが表示される（onModeSelectが機能している）
    // numberノードを置換できるのはnumberのみ（type制約による）
    expect(screen.getByRole('menuitem', { name: 'number' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: '戻る' })).toBeInTheDocument();
  });

  it('should pass onSelect callback to EditMenu', async () => {
    const user = userEvent.setup();
    const onTreeChange = vi.fn();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} onTreeChange={onTreeChange} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    // ルートノード（add）をクリック
    await user.click(nodeCards[1]); // addノード
    await user.click(screen.getByRole('menuitem', { name: '置換' }));
    
    // addノードをmultiplyに置換
    await user.click(screen.getByRole('menuitem', { name: 'multiply' }));
    
    // onSelectが機能してツリーが変更される
    expect(onTreeChange).toHaveBeenCalled();
  });

  it('should pass onClose callback to EditMenu', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    await user.click(nodeCards[0]);
    
    // メニューが開いている
    expect(screen.getByRole('menu')).toBeInTheDocument();
    
    // Escapeキーでメニューを閉じる
    await user.keyboard('{Escape}');
    
    // メニューが閉じる（onCloseが機能している）
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should pass all props together correctly', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button').filter(btn => 
      btn.classList.contains('node-card')
    );
    
    // メニューを開く
    await user.click(nodeCards[0]);
    
    const menu = screen.getByRole('menu');
    
    // coordinates: スタイルが設定されている
    expect(menu.style.top).not.toBe('');
    expect(menu.style.left).not.toBe('');
    
    // isOpen: メニューが表示されている
    expect(menu).toBeInTheDocument();
    
    // mode=null: メインメニュー項目が表示
    expect(screen.getByRole('menuitem', { name: '置換' })).toBeInTheDocument();
    
    // サブメニューに移動
    await user.click(screen.getByRole('menuitem', { name: '置換' }));
    
    // mode='replace': サブメニュー項目が表示（numberノードを置換できるのはnumberのみ）
    expect(screen.getByRole('menuitem', { name: 'number' })).toBeInTheDocument();
    
    // onBackToMainMenu: 戻るボタンが機能
    await user.click(screen.getByRole('menuitem', { name: '戻る' }));
    expect(screen.getByRole('menuitem', { name: '置換' })).toBeInTheDocument();
  });
});
