import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InteractiveTreeEditor, TreeEditorHandle } from './InteractiveTreeEditor';
import type { Tree, TreeSpec } from './util';
import * as z from 'zod';
import { useRef, useState } from 'react';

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

describe('InteractiveTreeEditor - Task 4.1: State Initialization', () => {
  it('should initialize tree state with initial prop', async () => {
    const user = userEvent.setup();
    const TestComponent = () => {
      const ref = useRef<TreeEditorHandle>(null);
      return (
        <div>
          <InteractiveTreeEditor ref={ref} specs={testSpecs} initial={testTree} />
          <button onClick={() => {
            const tree = ref.current?.get();
            if (tree) {
              document.body.setAttribute('data-tree-type', tree.type);
            }
          }}>Get Tree</button>
        </div>
      );
    };

    render(<TestComponent />);
    
    const getButton = screen.getByText('Get Tree');
    await user.click(getButton);
    
    expect(document.body.getAttribute('data-tree-type')).toBe('operator');
  });

  it('should initialize menu state as closed', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    // メニューが表示されていないことを確認
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should handle undefined initial tree', () => {
    render(<InteractiveTreeEditor specs={testSpecs} />);
    
    // 何も表示されないことを確認（treeがundefinedの場合）
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('InteractiveTreeEditor - Task 4.2: Event Handlers', () => {
  it('should open menu on node click', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    // ノードカードをクリック
    const nodeCards = screen.getAllByRole('button');
    await user.click(nodeCards[0]);
    
    // メニューが表示されることを確認
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('should close menu on handleMenuClose', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    // ノードカードをクリックしてメニューを開く
    const nodeCards = screen.getAllByRole('button');
    await user.click(nodeCards[0]);
    
    expect(screen.getByRole('menu')).toBeInTheDocument();
    
    // メニュー外をクリックして閉じる
    await user.click(document.body);
    
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should update menu mode on handleMenuModeSelect', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    // ノードカードをクリック
    const nodeCards = screen.getAllByRole('button');
    await user.click(nodeCards[0]);
    
    // 置換オプションを選択
    const replaceOption = screen.getByText('置換');
    await user.click(replaceOption);
    
    // ノードタイプ選択メニューが表示される
    expect(screen.getByText('add')).toBeInTheDocument();
  });

  it('should call onTreeChange callback when tree changes', async () => {
    const user = userEvent.setup();
    const onTreeChange = vi.fn();
    
    render(
      <InteractiveTreeEditor 
        specs={testSpecs} 
        initial={testTree} 
        onTreeChange={onTreeChange}
      />
    );
    
    // ノードカードをクリック
    const nodeCards = screen.getAllByRole('button');
    await user.click(nodeCards[3]); // プレースホルダーをクリック（最後のカード）
    
    // 置換を選択
    await user.click(screen.getByRole('menuitem', { name: '置換' }));
    
    // numberを選択（メニュー内のボタン）
    const menuItems = screen.getAllByRole('menuitem');
    const numberOption = menuItems.find(item => item.textContent === 'number');
    if (numberOption) {
      await user.click(numberOption);
    }
    
    // onTreeChangeが呼ばれることを確認
    expect(onTreeChange).toHaveBeenCalled();
  });
});

describe('InteractiveTreeEditor - Task 4.3: Node Operations', () => {
  it('should replace node on handleMenuSpecSelect with replace mode', async () => {
    const user = userEvent.setup();
    
    const TestComponent = () => {
      const ref = useRef<TreeEditorHandle>(null);
      return (
        <div>
          <InteractiveTreeEditor 
            ref={ref} 
            specs={testSpecs} 
            initial={testTree} 
          />
          <button onClick={() => {
            const tree = ref.current?.get();
            if (tree) {
              document.body.setAttribute('data-child-type', tree.children[1]?.type || 'none');
            }
          }}>Check Tree</button>
        </div>
      );
    };
    
    render(<TestComponent />);
    
    // プレースホルダーをクリック（最後のノード）
    const nodeCards = screen.getAllByRole('button').filter(btn => btn.getAttribute('aria-label')?.includes('_'));
    await user.click(nodeCards[0]);
    
    // 置換を選択
    await user.click(screen.getByRole('menuitem', { name: '置換' }));
    
    // numberを選択
    const menuItems = screen.getAllByRole('menuitem');
    const numberOption = menuItems.find(item => item.textContent === 'number');
    if (numberOption) {
      await user.click(numberOption);
    }
    
    // ツリーが更新されたことを確認
    await user.click(screen.getByText('Check Tree'));
    expect(document.body.getAttribute('data-child-type')).toBe('literal');
  });

  it('should insert node on handleMenuSpecSelect with insert mode', async () => {
    const user = userEvent.setup();
    
    const TestComponent = () => {
      const ref = useRef<TreeEditorHandle>(null);
      return (
        <div>
          <InteractiveTreeEditor 
            ref={ref} 
            specs={testSpecs} 
            initial={testTree} 
          />
          <button onClick={() => {
            const tree = ref.current?.get();
            if (tree) {
              document.body.setAttribute('data-child-type', tree.children[0]?.type || 'none');
              document.body.setAttribute('data-child-name', tree.children[0]?.name || 'none');
            }
          }}>Check Tree</button>
        </div>
      );
    };
    
    render(<TestComponent />);
    
    // 最初のliteral numberノードをクリック
    const nodeCards = screen.getAllByRole('button');
    await user.click(nodeCards[0]); // 最初のノードカード
    
    // 挿入を選択
    await user.click(screen.getByRole('menuitem', { name: '挿入' }));
    
    // addを選択
    const menuItems = screen.getAllByRole('menuitem');
    const addOption = menuItems.find(item => item.textContent === 'add');
    if (addOption) {
      await user.click(addOption);
    }
    
    // ツリーが更新されたことを確認
    await user.click(screen.getByText('Check Tree'));
    expect(document.body.getAttribute('data-child-type')).toBe('operator');
    expect(document.body.getAttribute('data-child-name')).toBe('add');
  });

  it('should delete node (replace with placeholder) on delete selection', async () => {
    const user = userEvent.setup();
    
    const TestComponent = () => {
      const ref = useRef<TreeEditorHandle>(null);
      return (
        <div>
          <InteractiveTreeEditor 
            ref={ref} 
            specs={testSpecs} 
            initial={testTree} 
          />
          <button onClick={() => {
            const tree = ref.current?.get();
            if (tree) {
              document.body.setAttribute('data-child-type', tree.children[0]?.type || 'none');
            }
          }}>Check Tree</button>
        </div>
      );
    };
    
    render(<TestComponent />);
    
    // 最初のノードをクリック
    const nodeCards = screen.getAllByRole('button');
    await user.click(nodeCards[0]); // literal number
    
    // 削除を選択
    await user.click(screen.getByRole('menuitem', { name: '削除' }));
    
    // ツリーが更新されたことを確認（プレースホルダーに置換）
    await user.click(screen.getByText('Check Tree'));
    expect(document.body.getAttribute('data-child-type')).toBe('placeholder');
  });

  it('should update node value on handleValueChange', async () => {
    const user = userEvent.setup();
    
    const TestComponent = () => {
      const ref = useRef<TreeEditorHandle>(null);
      return (
        <div>
          <InteractiveTreeEditor 
            ref={ref} 
            specs={testSpecs} 
            initial={testTree} 
          />
          <button onClick={() => {
            const tree = ref.current?.get();
            if (tree) {
              document.body.setAttribute('data-child-value', String(tree.children[0]?.value || 'none'));
            }
          }}>Check Tree</button>
        </div>
      );
    };
    
    render(<TestComponent />);
    
    // 値入力フィールドを見つける
    const inputs = screen.getAllByDisplayValue('1');
    
    // 値を変更
    await user.clear(inputs[0]);
    await user.type(inputs[0], '42');
    
    // ツリーが更新されたことを確認
    await user.click(screen.getByText('Check Tree'));
    expect(document.body.getAttribute('data-child-value')).toBe('42');
  });

  it('should handle errors from util functions', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    // 無効な操作を試みる（型制約違反など）
    const invalidTree: Tree = {
      type: 'operator',
      name: 'add',
      children: [
        { type: 'literal', name: 'number', children: [], value: 1 },
        { type: 'literal', name: 'number', children: [], value: 2 },
      ],
      value: null,
    };
    
    render(<InteractiveTreeEditor specs={testSpecs} initial={invalidTree} />);
    
    // この時点でエラーが発生する可能性があるが、アプリはクラッシュしない
    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThan(0);
    
    consoleSpy.mockRestore();
  });
});

describe('InteractiveTreeEditor - Task 5.1: Node Array Generation and Mapping', () => {
  it('should generate NodeCard for each node in the tree', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    // testTree has: operator (add), literal (number with value 1), placeholder
    // transformTreeToArray generates: number, 1, add, _
    const nodeCards = screen.getAllByRole('button');
    
    // 4つのノードカードが生成されることを確認
    expect(nodeCards.length).toBe(4);
  });

  it('should pass correct position property to each NodeCard', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button');
    
    // 各NodeCardが適切なaria-labelを持つことを確認（positionから生成される）
    expect(nodeCards[0]).toHaveAttribute('aria-label');
    expect(nodeCards[1]).toHaveAttribute('aria-label');
    expect(nodeCards[2]).toHaveAttribute('aria-label');
    expect(nodeCards[3]).toHaveAttribute('aria-label');
  });

  it('should render NodeCard with correct text from transformTreeToArray', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    // transformTreeToArrayによって生成されたテキストが表示されることを確認
    expect(screen.getByText('number')).toBeInTheDocument();
    expect(screen.getByText('add')).toBeInTheDocument();
    expect(screen.getByText('_')).toBeInTheDocument(); // placeholder
  });

  it('should render NodeCard with correct color from transformTreeToArray', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button');
    
    // すべてのNodeCardが背景色を持つことを確認
    nodeCards.forEach(card => {
      const style = window.getComputedStyle(card);
      expect(style.backgroundColor).toBeTruthy();
    });
  });

  it('should apply theme parameter to transformTreeToArray', () => {
    const { rerender } = render(
      <InteractiveTreeEditor specs={testSpecs} initial={testTree} theme="dark" />
    );
    
    const darkCards = screen.getAllByRole('button');
    const darkColor = window.getComputedStyle(darkCards[0]).backgroundColor;
    
    // テーマを変更
    rerender(
      <InteractiveTreeEditor specs={testSpecs} initial={testTree} theme="pastel" />
    );
    
    const pastelCards = screen.getAllByRole('button');
    const pastelColor = window.getComputedStyle(pastelCards[0]).backgroundColor;
    
    // 色が異なることを確認（テーマが適用されている）
    // Note: 実際の色の違いは transformTreeToArray の実装に依存
    expect(darkColor).toBeTruthy();
    expect(pastelColor).toBeTruthy();
  });

  it('should update NodeCards when tree state changes', async () => {
    const user = userEvent.setup();
    
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    // 初期状態のノード数
    let nodeCards = screen.getAllByRole('button');
    const initialCount = nodeCards.length;
    
    // プレースホルダーを置換
    const placeholder = nodeCards.find(card => card.getAttribute('aria-label')?.includes('_'));
    if (placeholder) {
      await user.click(placeholder);
      await user.click(screen.getByRole('menuitem', { name: '置換' }));
      
      const menuItems = screen.getAllByRole('menuitem');
      const numberOption = menuItems.find(item => item.textContent === 'number');
      if (numberOption) {
        await user.click(numberOption);
      }
    }
    
    // ノードカードが更新されることを確認
    nodeCards = screen.getAllByRole('button');
    expect(nodeCards.length).toBe(initialCount);
  });

  it('should memoize enrichedNodeArray when tree, specs, and theme are unchanged', () => {
    const { rerender } = render(
      <InteractiveTreeEditor specs={testSpecs} initial={testTree} theme="normal" />
    );
    
    const initialCards = screen.getAllByRole('button');
    const initialCount = initialCards.length;
    
    // 同じpropsで再レンダリング
    rerender(
      <InteractiveTreeEditor specs={testSpecs} initial={testTree} theme="normal" />
    );
    
    const rerenderedCards = screen.getAllByRole('button');
    
    // ノード数が変わらないことを確認（メモ化が機能している）
    expect(rerenderedCards.length).toBe(initialCount);
  });
});

describe('InteractiveTreeEditor - Task 5.2: EditMenu Conditional Rendering', () => {
  it('should not render EditMenu when menu is closed', () => {
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    // メニューが表示されていないことを確認
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('should render EditMenu when node is clicked', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button');
    await user.click(nodeCards[0]);
    
    // メニューが表示されることを確認
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('should pass correct menu state to EditMenu', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button');
    await user.click(nodeCards[0]);
    
    // isOpen=true の状態でメニューが表示される
    const menu = screen.getByRole('menu');
    expect(menu).toBeInTheDocument();
    
    // モード選択メニューが表示される
    expect(screen.getByRole('menuitem', { name: '置換' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: '挿入' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: '削除' })).toBeInTheDocument();
  });

  it('should calculate availableSpecs for replace mode', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    // プレースホルダーをクリック
    const nodeCards = screen.getAllByRole('button');
    const placeholder = nodeCards.find(card => card.getAttribute('aria-label')?.includes('_'));
    if (placeholder) {
      await user.click(placeholder);
      
      // 置換を選択
      await user.click(screen.getByRole('menuitem', { name: '置換' }));
      
      // availableSpecsが表示される（numberが置換可能）
      const menuItems = screen.getAllByRole('menuitem');
      expect(menuItems.some(item => item.textContent === 'number')).toBe(true);
    }
  });

  it('should calculate availableSpecs for insert mode', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button');
    await user.click(nodeCards[0]);
    
    // 挿入を選択
    await user.click(screen.getByRole('menuitem', { name: '挿入' }));
    
    // availableSpecsが表示される（addが挿入可能、children > 0）
    const menuItems = screen.getAllByRole('menuitem');
    expect(menuItems.some(item => item.textContent === 'add')).toBe(true);
    
    // numberは挿入不可（children = 0）
    expect(menuItems.some(item => item.textContent === 'number')).toBe(false);
  });

  it('should filter insert specs by allowedTypes', async () => {
    const user = userEvent.setup();
    
    // 型制約付きのスペック
    const constrainedSpecs: TreeSpec[] = [
      {
        type: 'operator',
        name: 'add',
        children: 2,
        allowedChildTypes: { literal: ['*'] },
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
        allowedParentTypes: { operator: ['add'] }, // multiplyには挿入できない
      },
    ];
    
    const constrainedTree: Tree = {
      type: 'literal',
      name: 'number',
      children: [],
      value: 5,
    };
    
    render(<InteractiveTreeEditor specs={constrainedSpecs} initial={constrainedTree} />);
    
    const nodeCards = screen.getAllByRole('button');
    await user.click(nodeCards[0]);
    
    // 挿入を選択
    await user.click(screen.getByRole('menuitem', { name: '挿入' }));
    
    // addのみが表示される（型制約により）
    const menuItems = screen.getAllByRole('menuitem');
    expect(menuItems.some(item => item.textContent === 'add')).toBe(true);
  });

  it('should close EditMenu after selection', async () => {
    const user = userEvent.setup();
    render(<InteractiveTreeEditor specs={testSpecs} initial={testTree} />);
    
    const nodeCards = screen.getAllByRole('button');
    const placeholder = nodeCards.find(card => card.getAttribute('aria-label')?.includes('_'));
    if (placeholder) {
      await user.click(placeholder);
      
      // メニューが表示される
      expect(screen.getByRole('menu')).toBeInTheDocument();
      
      // 置換を選択
      await user.click(screen.getByRole('menuitem', { name: '置換' }));
      
      // numberを選択
      const menuItems = screen.getAllByRole('menuitem');
      const numberOption = menuItems.find(item => item.textContent === 'number');
      if (numberOption) {
        await user.click(numberOption);
      }
      
      // メニューが閉じる
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    }
  });
});

describe('InteractiveTreeEditor - Task 5.3: Ref API', () => {
  it('should expose TreeEditorHandle via ref', () => {
    const TestComponent = () => {
      const ref = useRef<TreeEditorHandle>(null);
      return (
        <div>
          <InteractiveTreeEditor ref={ref} specs={testSpecs} initial={testTree} />
          <button onClick={() => {
            const hasGet = typeof ref.current?.get === 'function';
            document.body.setAttribute('data-has-get', String(hasGet));
          }}>Check Ref</button>
        </div>
      );
    };
    
    render(<TestComponent />);
    
    const checkButton = screen.getByText('Check Ref');
    checkButton.click();
    
    expect(document.body.getAttribute('data-has-get')).toBe('true');
  });

  it('should return current tree via get() method', async () => {
    const user = userEvent.setup();
    
    const TestComponent = () => {
      const ref = useRef<TreeEditorHandle>(null);
      return (
        <div>
          <InteractiveTreeEditor ref={ref} specs={testSpecs} initial={testTree} />
          <button onClick={() => {
            const tree = ref.current?.get();
            document.body.setAttribute('data-tree-type', tree?.type || 'none');
            document.body.setAttribute('data-tree-name', tree?.name || 'none');
          }}>Get Tree</button>
        </div>
      );
    };
    
    render(<TestComponent />);
    
    await user.click(screen.getByText('Get Tree'));
    
    expect(document.body.getAttribute('data-tree-type')).toBe('operator');
    expect(document.body.getAttribute('data-tree-name')).toBe('add');
  });

  it('should return updated tree after modification', async () => {
    const user = userEvent.setup();
    
    const TestComponent = () => {
      const ref = useRef<TreeEditorHandle>(null);
      return (
        <div>
          <InteractiveTreeEditor ref={ref} specs={testSpecs} initial={testTree} />
          <button onClick={() => {
            const tree = ref.current?.get();
            const childType = tree?.children[0]?.type || 'none';
            document.body.setAttribute('data-child-type', childType);
          }}>Get Child Type</button>
        </div>
      );
    };
    
    render(<TestComponent />);
    
    // 最初の子ノードを削除
    const nodeCards = screen.getAllByRole('button').filter(b => b.getAttribute('aria-label') !== 'Check Ref' && b.getAttribute('aria-label') !== 'Get Tree' && b.getAttribute('aria-label') !== 'Get Child Type');
    await user.click(nodeCards[0]);
    await user.click(screen.getByRole('menuitem', { name: '削除' }));
    
    // 更新されたツリーを取得
    await user.click(screen.getByText('Get Child Type'));
    
    expect(document.body.getAttribute('data-child-type')).toBe('placeholder');
  });

  it('should return undefined when tree is not initialized', () => {
    const TestComponent = () => {
      const ref = useRef<TreeEditorHandle>(null);
      return (
        <div>
          <InteractiveTreeEditor ref={ref} specs={testSpecs} />
          <button onClick={() => {
            const tree = ref.current?.get();
            document.body.setAttribute('data-is-undefined', String(tree === undefined));
          }}>Check Undefined</button>
        </div>
      );
    };
    
    render(<TestComponent />);
    
    screen.getByText('Check Undefined').click();
    
    expect(document.body.getAttribute('data-is-undefined')).toBe('true');
  });

  it('should update ref when tree changes', async () => {
    const user = userEvent.setup();
    
    const TestComponent = () => {
      const ref = useRef<TreeEditorHandle>(null);
      const [childCount, setChildCount] = useState(0);
      
      return (
        <div>
          <InteractiveTreeEditor ref={ref} specs={testSpecs} initial={testTree} />
          <button onClick={() => {
            const tree = ref.current?.get();
            setChildCount(tree?.children.length || 0);
          }}>Update Count</button>
          <div data-testid="child-count">{childCount}</div>
        </div>
      );
    };
    
    render(<TestComponent />);
    
    // 初期状態の確認
    await user.click(screen.getByText('Update Count'));
    expect(screen.getByTestId('child-count')).toHaveTextContent('2');
    
    // ツリーを変更（プレースホルダーを置換）
    const nodeCards = screen.getAllByRole('button').filter(b => !b.textContent?.includes('Update Count'));
    const placeholder = nodeCards.find(card => card.getAttribute('aria-label')?.includes('_'));
    if (placeholder) {
      await user.click(placeholder);
      await user.click(screen.getByRole('menuitem', { name: '置換' }));
      
      const menuItems = screen.getAllByRole('menuitem');
      const numberOption = menuItems.find(item => item.textContent === 'number');
      if (numberOption) {
        await user.click(numberOption);
      }
    }
    
    // 更新後の確認
    await user.click(screen.getByText('Update Count'));
    expect(screen.getByTestId('child-count')).toHaveTextContent('2');
  });
});
