import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { InteractiveTreeEditor } from './InteractiveTreeEditor';
import type { Tree, TreeSpec } from './util';
import * as z from 'zod';

// タスク 7.1: 置換可能ノードのフィルタリング

describe('InteractiveTreeEditor - Task 7.1: Replace Type Filtering', () => {
  // テスト用のスペック定義
  const specsWithConstraints: TreeSpec[] = [
    {
      type: 'operator',
      name: 'add',
      children: 2,
      allowedChildTypes: { 'literal': ['number'], 'expression': ['*'] },
    },
    {
      type: 'operator',
      name: 'multiply',
      children: 2,
      allowedChildTypes: { 'literal': ['number'], 'expression': ['*'] },
    },
    {
      type: 'operator',
      name: 'negate',
      children: 1,
      allowedChildTypes: { 'literal': ['number'], 'expression': ['*'] },
    },
    {
      type: 'literal',
      name: 'number',
      children: 0,
      value: z.number(),
      allowedParentTypes: { 'operator': ['*'] },
    },
    {
      type: 'expression',
      name: 'parenthesized',
      children: 1,
      allowedChildTypes: { 'literal': ['number'], 'expression': ['*'] },
      allowedParentTypes: { 'operator': ['*'] },
    },
    {
      type: 'placeholder',
      name: 'placeholder',
      children: 0,
    },
  ];

  it('should filter replace menu to show only allowed types with matching child count', async () => {
    const user = userEvent.setup();
    
    // add(number, placeholder) というツリー
    const testTree: Tree = {
      type: 'operator',
      name: 'add',
      children: [
        { type: 'literal', name: 'number', children: [], value: 5 },
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
      ],
      value: null,
    };

    render(<InteractiveTreeEditor specs={specsWithConstraints} initial={testTree} />);

    // addノード（子要素数2）をクリック
    const addNode = screen.getByRole('button', { name: /add/i });
    await user.click(addNode);

    // メニューが開く（モード選択状態）
    expect(screen.getByRole('menu')).toBeTruthy();
    
    // 置換モードを選択
    const replaceButton = screen.getByRole('menuitem', { name: /置換/i });
    await user.click(replaceButton);

    // 子要素数が2のoperatorのみ表示される（add, multiply）
    // negate（子要素数1）は表示されない
    const menuItems = screen.getAllByRole('menuitem');
    const menuTexts = menuItems.map(item => item.textContent);
    
    expect(menuTexts).toContain('add');
    expect(menuTexts).toContain('multiply');
    expect(menuTexts).not.toContain('negate');
  });

  it('should filter based on parent allowedChildTypes constraint', async () => {
    const user = userEvent.setup();
    
    const specsWithParentConstraint: TreeSpec[] = [
      {
        type: 'container',
        name: 'root',
        children: 1,
        allowedChildTypes: { 'section': ['*'] },
      },
      {
        type: 'section',
        name: 'header',
        children: 0,
        allowedParentTypes: { 'container': ['*'] },
      },
      {
        type: 'section',
        name: 'footer',
        children: 0,
        allowedParentTypes: { 'container': ['*'] },
      },
      {
        type: 'content',
        name: 'paragraph',
        children: 0,
        // containerの子として許可されていない
      },
      {
        type: 'placeholder',
        name: 'placeholder',
        children: 0,
      },
    ];

    const testTree: Tree = {
      type: 'container',
      name: 'root',
      children: [
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
      ],
      value: null,
    };

    render(<InteractiveTreeEditor specs={specsWithParentConstraint} initial={testTree} />);

    // placeholderをクリック（"_"として表示される）
    const placeholderNode = screen.getByRole('button', { name: /_/i });
    await user.click(placeholderNode);

    // 置換モードを選択
    const replaceButton = screen.getByRole('menuitem', { name: /置換/i });
    await user.click(replaceButton);

    // allowedChildTypesに'section'が含まれるため、headerとfooterのみ表示
    // paragraphは表示されない
    const menuItems = screen.getAllByRole('menuitem');
    const menuTexts = menuItems.map(item => item.textContent);
    
    expect(menuTexts).toContain('header');
    expect(menuTexts).toContain('footer');
    expect(menuTexts).not.toContain('paragraph');
  });

  it('should filter based on candidate allowedParentTypes constraint', async () => {
    const user = userEvent.setup();
    
    const specsWithCandidateConstraint: TreeSpec[] = [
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
        allowedParentTypes: { 'operator': ['*'] }, // operatorの子としてのみ許可
      },
      {
        type: 'literal',
        name: 'string',
        children: 0,
        value: z.string(),
        allowedParentTypes: { 'text-container': ['*'] }, // operatorの子として許可されない
      },
      {
        type: 'placeholder',
        name: 'placeholder',
        children: 0,
      },
    ];

    const testTree: Tree = {
      type: 'operator',
      name: 'add',
      children: [
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
      ],
      value: null,
    };

    render(<InteractiveTreeEditor specs={specsWithCandidateConstraint} initial={testTree} />);

    // 最初のplaceholderをクリック（"_"として表示される）
    const nodeCards = screen.getAllByRole('button');
    const placeholders = nodeCards.filter(card => card.textContent === '_');
    await user.click(placeholders[0]);

    // 置換モードを選択
    const replaceButton = screen.getByRole('menuitem', { name: /置換/i });
    await user.click(replaceButton);

    // numberは表示される（allowedParentTypesが'operator'を含む）
    const menuItems = screen.getAllByRole('menuitem');
    const menuTexts = menuItems.map(item => item.textContent);
    
    expect(menuTexts).toContain('number');
    
    // stringは表示されない（allowedParentTypesが'operator'を含まない）
    expect(menuTexts).not.toContain('string');
  });

  it('should show all compatible types when no constraints are defined', async () => {
    const user = userEvent.setup();
    
    const specsWithoutConstraints: TreeSpec[] = [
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
      {
        type: 'placeholder',
        name: 'placeholder',
        children: 0,
      },
    ];

    const testTree: Tree = {
      type: 'operator',
      name: 'add',
      children: [
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
      ],
      value: null,
    };

    render(<InteractiveTreeEditor specs={specsWithoutConstraints} initial={testTree} />);

    // placeholderをクリック（"_"として表示される）
    const placeholders = screen.getAllByRole('button').filter(card => card.textContent === '_');
    await user.click(placeholders[0]);

    // 置換モードを選択
    const replaceButton = screen.getByRole('menuitem', { name: /置換/i });
    await user.click(replaceButton);

    // 子要素数0のノード（number, placeholder）が表示される
    const menuItems = screen.getAllByRole('menuitem');
    const menuTexts = menuItems.map(item => item.textContent);
    
    expect(menuTexts).toContain('number');
    expect(menuTexts).toContain('placeholder');
    
    // 子要素数2のノード（add, multiply）は表示されない
    expect(menuTexts).not.toContain('add');
    expect(menuTexts).not.toContain('multiply');
  });

  it('should prevent constraint violations by filtering before menu display', async () => {
    const user = userEvent.setup();
    const onTreeChange = vi.fn();
    
    const specsWithStrictConstraints: TreeSpec[] = [
      {
        type: 'typed-container',
        name: 'number-only',
        children: 1,
        allowedChildTypes: { 'literal': ['number'] },
      },
      {
        type: 'literal',
        name: 'number',
        children: 0,
        value: z.number(),
      },
      {
        type: 'literal',
        name: 'string',
        children: 0,
        value: z.string(),
      },
      {
        type: 'placeholder',
        name: 'placeholder',
        children: 0,
      },
    ];

    const testTree: Tree = {
      type: 'typed-container',
      name: 'number-only',
      children: [
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
      ],
      value: null,
    };

    render(
      <InteractiveTreeEditor 
        specs={specsWithStrictConstraints} 
        initial={testTree}
        onTreeChange={onTreeChange}
      />
    );

    // placeholderをクリック（"_"として表示される）
    const placeholderNode = screen.getByRole('button', { name: /_/i });
    await user.click(placeholderNode);

    // 置換モードを選択
    const replaceButton = screen.getByRole('menuitem', { name: /置換/i });
    await user.click(replaceButton);

    // numberのみ表示される（stringは親のallowedChildTypesによってフィルタリングされる）
    const menuItems = screen.getAllByRole('menuitem');
    const menuTexts = menuItems.map(item => item.textContent);
    
    expect(menuTexts).toContain('number');
    expect(menuTexts).not.toContain('string');

    // numberを選択
    const numberItem = menuItems.find(item => item.textContent === 'number');
    await user.click(numberItem!);

    // ツリーが更新される（制約違反なし）
    expect(onTreeChange).toHaveBeenCalled();
  });

  it('should use getAllowedReplaceTypes for filtering logic', async () => {
    const user = userEvent.setup();
    
    // getAllowedReplaceTypesが正しく呼び出されることを間接的に検証
    // このテストでは、同じ子要素数を持つノードのみが表示されることを確認
    const specs: TreeSpec[] = [
      {
        type: 'unary',
        name: 'negate',
        children: 1,
      },
      {
        type: 'unary',
        name: 'abs',
        children: 1,
      },
      {
        type: 'binary',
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
        type: 'placeholder',
        name: 'placeholder',
        children: 0,
      },
    ];

    const testTree: Tree = {
      type: 'unary',
      name: 'negate',
      children: [
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
      ],
      value: null,
    };

    render(<InteractiveTreeEditor specs={specs} initial={testTree} />);

    // negateノード（子要素数1）をクリック
    const negateNode = screen.getByRole('button', { name: /negate/i });
    await user.click(negateNode);

    // 置換モードを選択
    const replaceButton = screen.getByRole('menuitem', { name: /置換/i });
    await user.click(replaceButton);

    // 子要素数1のノード（negate, abs）のみ表示
    const menuItems = screen.getAllByRole('menuitem');
    const menuTexts = menuItems.map(item => item.textContent);
    
    expect(menuTexts).toContain('negate');
    expect(menuTexts).toContain('abs');
    
    // 子要素数が異なるノードは表示されない
    expect(menuTexts).not.toContain('add');
  });

  it('should handle complex nested constraints correctly', async () => {
    const user = userEvent.setup();
    
    // より現実的な制約設定: 親の制約を満たすノードがある場合
    const complexSpecs: TreeSpec[] = [
      {
        type: 'container',
        name: 'form',
        children: 2,
        allowedChildTypes: { 'input': ['*'], 'label': ['*'] },
      },
      {
        type: 'input',
        name: 'text-input',
        children: 0,
        allowedParentTypes: { 'container': ['*'] },
      },
      {
        type: 'input',
        name: 'number-input',
        children: 0,
        allowedParentTypes: { 'container': ['*'] },
      },
      {
        type: 'label',
        name: 'form-label',
        children: 0,
        allowedParentTypes: { 'container': ['*'] },
      },
      {
        type: 'button',
        name: 'submit',
        children: 0,
        // containerの子として許可されていない
      },
      {
        type: 'placeholder',
        name: 'placeholder',
        children: 0,
      },
    ];

    const testTree: Tree = {
      type: 'container',
      name: 'form',
      children: [
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
      ],
      value: null,
    };

    render(<InteractiveTreeEditor specs={complexSpecs} initial={testTree} />);

    // 最初のplaceholderをクリック（"_"として表示される）
    const placeholders = screen.getAllByRole('button').filter(card => card.textContent === '_');
    await user.click(placeholders[0]);

    // 置換モードを選択
    const replaceButton = screen.getByRole('menuitem', { name: /置換/i });
    await user.click(replaceButton);

    // containerのallowedChildTypesに含まれるinputとlabelのみ表示
    const menuItems = screen.getAllByRole('menuitem');
    const menuTexts = menuItems.map(item => item.textContent);
    
    expect(menuTexts).toContain('text-input');
    expect(menuTexts).toContain('number-input');
    expect(menuTexts).toContain('form-label');
    
    // buttonはcontainerのallowedChildTypesに含まれないので表示されない
    expect(menuTexts).not.toContain('submit');
  });
});
