import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { InteractiveTreeEditor } from './InteractiveTreeEditor';
import type { Tree, TreeSpec } from './util';
import * as z from 'zod';

// タスク 7.2: 挿入可能ノードのフィルタリング

describe('InteractiveTreeEditor - Task 7.2: Insert Type Filtering', () => {
  it('should filter insert menu to show only nodes with children > 0', async () => {
    const user = userEvent.setup();
    
    const specs: TreeSpec[] = [
      {
        type: 'operator',
        name: 'add',
        children: 2, // 子要素あり
      },
      {
        type: 'operator',
        name: 'multiply',
        children: 2, // 子要素あり
      },
      {
        type: 'unary',
        name: 'negate',
        children: 1, // 子要素あり
      },
      {
        type: 'literal',
        name: 'number',
        children: 0, // 子要素なし → 挿入不可
        value: z.number(),
      },
      {
        type: 'placeholder',
        name: 'placeholder',
        children: 0, // 子要素なし → 挿入不可
      },
    ];

    const testTree: Tree = {
      type: 'operator',
      name: 'add',
      children: [
        { type: 'literal', name: 'number', children: [], value: 5 },
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
      ],
      value: null,
    };

    render(<InteractiveTreeEditor specs={specs} initial={testTree} />);

    // numberノードをクリック
    const numberNode = screen.getByRole('button', { name: /number/i });
    await user.click(numberNode);

    // 挿入モードを選択
    const insertButton = screen.getByRole('menuitem', { name: /挿入/i });
    await user.click(insertButton);

    // 子要素数 > 0 のノードのみ表示
    const menuItems = screen.getAllByRole('menuitem');
    const menuTexts = menuItems.map(item => item.textContent);
    
    expect(menuTexts).toContain('add');
    expect(menuTexts).toContain('multiply');
    expect(menuTexts).toContain('negate');
    
    // 子要素数 = 0 のノードは表示されない
    expect(menuTexts).not.toContain('number');
    expect(menuTexts).not.toContain('placeholder');
  });

  it('should filter based on parent node type constraints', async () => {
    const user = userEvent.setup();
    
    const specs: TreeSpec[] = [
      {
        type: 'container',
        name: 'div',
        children: 2,
        allowedChildTypes: { 'section': ['*'] },
      },
      {
        type: 'section',
        name: 'header',
        children: 1,
        allowedParentTypes: { 'container': ['*'] },
      },
      {
        type: 'section',
        name: 'footer',
        children: 1,
        allowedParentTypes: { 'container': ['*'] },
      },
      {
        type: 'content',
        name: 'paragraph',
        children: 1,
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
      name: 'div',
      children: [
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
      ],
      value: null,
    };

    render(<InteractiveTreeEditor specs={specs} initial={testTree} />);

    // placeholderをクリック（"_"として表示される）
    const placeholderNode = screen.getAllByRole('button').filter(card => card.textContent === '_')[0];
    await user.click(placeholderNode);

    // 挿入モードを選択
    const insertButton = screen.getByRole('menuitem', { name: /挿入/i });
    await user.click(insertButton);

    // containerのallowedChildTypesに含まれ、children > 0 のノードのみ表示
    const menuItems = screen.getAllByRole('menuitem');
    const menuTexts = menuItems.map(item => item.textContent);
    
    expect(menuTexts).toContain('header');
    expect(menuTexts).toContain('footer');
    
    // paragraphはcontainerの子として許可されていない
    expect(menuTexts).not.toContain('paragraph');
  });

  it('should filter based on new node child type constraints', async () => {
    const user = userEvent.setup();
    
    const specs: TreeSpec[] = [
      {
        type: 'operator',
        name: 'add',
        children: 2,
        allowedChildTypes: { 
          'literal': ['number'], 
          'expression': ['*'],
          'operator': ['*'],
          'strict-operator': ['*']
        },
      },
      {
        type: 'strict-operator',
        name: 'divide',
        children: 2,
        allowedChildTypes: { 'literal': ['number'] }, // numberのみ許可
        allowedParentTypes: { 'operator': ['*'] }, // operatorの子として許可
      },
      {
        type: 'literal',
        name: 'number',
        children: 0,
        value: z.number(),
        allowedParentTypes: { 'operator': ['*'], 'strict-operator': ['*'] },
      },
      {
        type: 'expression',
        name: 'parenthesized',
        children: 1,
      },
      {
        type: 'placeholder',
        name: 'placeholder',
        children: 0,
      },
    ];

    // numberノードに挿入する場合、新しいノードはnumberを子として受け入れる必要がある
    const testTree: Tree = {
      type: 'operator',
      name: 'add',
      children: [
        { type: 'literal', name: 'number', children: [], value: 10 },
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
      ],
      value: null,
    };

    render(<InteractiveTreeEditor specs={specs} initial={testTree} />);

    // numberノードをクリック
    const numberNode = screen.getByRole('button', { name: /number/i });
    await user.click(numberNode);

    // 挿入モードを選択
    const insertButton = screen.getByRole('menuitem', { name: /挿入/i });
    await user.click(insertButton);

    // numberを子として許可するノードのみ表示
    const menuItems = screen.getAllByRole('menuitem');
    const menuTexts = menuItems.map(item => item.textContent);
    
    expect(menuTexts).toContain('add'); // numberとexpressionを許可
    expect(menuTexts).toContain('divide'); // numberのみ許可
  });

  it('should use getAllowedChildTypes for filtering logic', async () => {
    const user = userEvent.setup();
    
    const specs: TreeSpec[] = [
      {
        type: 'list',
        name: 'ordered-list',
        children: 3,
        allowedChildTypes: { 'item': ['*'] },
      },
      {
        type: 'list',
        name: 'unordered-list',
        children: 3,
        allowedChildTypes: { 'item': ['*'] },
      },
      {
        type: 'item',
        name: 'list-item',
        children: 1,
        allowedParentTypes: { 'list': ['*'] },
      },
      {
        type: 'container',
        name: 'div',
        children: 1,
        // itemの親として許可されていない
      },
      {
        type: 'placeholder',
        name: 'placeholder',
        children: 0,
      },
    ];

    const testTree: Tree = {
      type: 'item',
      name: 'list-item',
      children: [
        { type: 'placeholder', name: 'placeholder', children: [], value: null },
      ],
      value: null,
    };

    render(<InteractiveTreeEditor specs={specs} initial={testTree} />);

    // list-itemノードをクリック
    const itemNode = screen.getByRole('button', { name: /list-item/i });
    await user.click(itemNode);

    // 挿入モードを選択
    const insertButton = screen.getByRole('menuitem', { name: /挿入/i });
    await user.click(insertButton);

    // itemを子として許可するlistノードのみ表示
    const menuItems = screen.getAllByRole('menuitem');
    const menuTexts = menuItems.map(item => item.textContent);
    
    expect(menuTexts).toContain('ordered-list');
    expect(menuTexts).toContain('unordered-list');
    
    // divはitemの親として許可されていない
    expect(menuTexts).not.toContain('div');
  });

  it('should prevent constraint violations during insert operations', async () => {
    const user = userEvent.setup();
    const onTreeChange = vi.fn();
    
    const specs: TreeSpec[] = [
      {
        type: 'typed-container',
        name: 'number-container',
        children: 1,
        allowedChildTypes: { 'literal': ['number'], 'typed-container': ['number-container'] },
        allowedParentTypes: { 'typed-container': ['number-container'] },
      },
      {
        type: 'typed-container',
        name: 'string-container',
        children: 1,
        allowedChildTypes: { 'literal': ['string'] },
      },
      {
        type: 'literal',
        name: 'number',
        children: 0,
        value: z.number(),
        allowedParentTypes: { 'typed-container': ['number-container'] },
      },
      {
        type: 'literal',
        name: 'string',
        children: 0,
        value: z.string(),
        allowedParentTypes: { 'typed-container': ['string-container'] },
      },
      {
        type: 'placeholder',
        name: 'placeholder',
        children: 0,
      },
    ];

    // number型のliteralを含むツリー
    const testTree: Tree = {
      type: 'typed-container',
      name: 'number-container',
      children: [
        { type: 'literal', name: 'number', children: [], value: 42 },
      ],
      value: null,
    };

    render(
      <InteractiveTreeEditor 
        specs={specs} 
        initial={testTree}
        onTreeChange={onTreeChange}
      />
    );

    // numberノードをクリック
    const numberNode = screen.getByRole('button', { name: /number-container/i });
    await user.click(numberNode);

    // 挿入モードを選択
    const insertButton = screen.getByRole('menuitem', { name: /挿入/i });
    await user.click(insertButton);

    // number-containerのみ表示（numberを子として許可）
    const menuItems = screen.getAllByRole('menuitem');
    const menuTexts = menuItems.map(item => item.textContent);
    
    expect(menuTexts).toContain('number-container');
    
    // string-containerは表示されない（numberを子として許可しない）
    expect(menuTexts).not.toContain('string-container');

    // number-containerを選択して挿入
    const numberContainerItem = menuItems.find(item => item.textContent === 'number-container');
    await user.click(numberContainerItem!);

    // ツリーが更新される（制約違反なし）
    expect(onTreeChange).toHaveBeenCalled();
  });

  it('should show all nodes with children > 0 when no constraints defined', async () => {
    const user = userEvent.setup();
    
    const specs: TreeSpec[] = [
      {
        type: 'binary',
        name: 'add',
        children: 2,
      },
      {
        type: 'binary',
        name: 'multiply',
        children: 2,
      },
      {
        type: 'unary',
        name: 'negate',
        children: 1,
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
      type: 'literal',
      name: 'number',
      children: [],
      value: 5,
    };

    render(<InteractiveTreeEditor specs={specs} initial={testTree} />);

    // numberノードをクリック
    const numberNode = screen.getByRole('button', { name: /number/i });
    await user.click(numberNode);

    // 挿入モードを選択
    const insertButton = screen.getByRole('menuitem', { name: /挿入/i });
    await user.click(insertButton);

    // 制約がないため、children > 0 のすべてのノードが表示
    const menuItems = screen.getAllByRole('menuitem');
    const menuTexts = menuItems.map(item => item.textContent);
    
    expect(menuTexts).toContain('add');
    expect(menuTexts).toContain('multiply');
    expect(menuTexts).toContain('negate');
    
    // children = 0 のノードは表示されない
    expect(menuTexts).not.toContain('number');
    expect(menuTexts).not.toContain('placeholder');
  });

  it('should handle complex multi-level constraint hierarchies', async () => {
    const user = userEvent.setup();
    
    const specs: TreeSpec[] = [
      {
        type: 'document',
        name: 'page',
        children: 2,
        allowedChildTypes: { 'section': ['*'], 'header': ['*'] },
      },
      {
        type: 'section',
        name: 'body',
        children: 2,
        allowedParentTypes: { 'document': ['*'] },
        allowedChildTypes: { 'content': ['*'] },
      },
      {
        type: 'header',
        name: 'title',
        children: 1,
        allowedParentTypes: { 'document': ['*'], 'header': ['*'] },
        allowedChildTypes: { 'text': ['*'], 'header': ['title'] },
      },
      {
        type: 'content',
        name: 'paragraph',
        children: 1,
        allowedParentTypes: { 'section': ['*'] },
      },
      {
        type: 'text',
        name: 'label',
        children: 0,
        value: z.string(),
        allowedParentTypes: { 'header': ['*'] },
      },
      {
        type: 'placeholder',
        name: 'placeholder',
        children: 0,
      },
    ];

    // labelノード（textタイプ）に挿入する場合
    const testTree: Tree = {
      type: 'header',
      name: 'title',
      children: [
        { type: 'text', name: 'label', children: [], value: 'Hello' },
      ],
      value: null,
    };

    render(<InteractiveTreeEditor specs={specs} initial={testTree} />);

    // labelノードをクリック
    const labelNode = screen.getByRole('button', { name: /title/i });
    await user.click(labelNode);

    // 挿入モードを選択
    const insertButton = screen.getByRole('menuitem', { name: /挿入/i });
    await user.click(insertButton);

    // labelを子として許可し、children > 0 のノードを表示
    // titleはtextを子として許可する
    const menuItems = screen.getAllByRole('menuitem');
    const menuTexts = menuItems.map(item => item.textContent);
    
    expect(menuTexts).toContain('title');
    
    // bodyはcontentのみ許可するのでtextは許可されない
    expect(menuTexts).not.toContain('body');
  });
});
