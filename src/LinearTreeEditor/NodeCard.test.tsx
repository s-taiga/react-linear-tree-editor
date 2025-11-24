import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as z from 'zod';
import { NodeCard } from './NodeCard';

describe('NodeCard', () => {
  describe('基本レンダリング (Task 2.1)', () => {
    it('テキストと背景色が正しく表示される', () => {
      const onClick = vi.fn();
      const color: [number, number, number] = [255, 200, 100];
      
      render(
        <NodeCard
          text="test-node"
          color={color}
          position={[0]}
          isSelected={false}
          hasValue={false}
          onClick={onClick}
        />
      );
      
      const card = screen.getByRole('button');
      expect(card).toBeInTheDocument();
      expect(card).toHaveTextContent('test-node');
      
      // 背景色がRGB値に基づいて設定されていることを確認
      const styles = window.getComputedStyle(card);
      expect(styles.backgroundColor).toBeTruthy();
    });

    it('選択状態に応じてスタイルが適用される', () => {
      const onClick = vi.fn();
      
      const { rerender } = render(
        <NodeCard
          text="node"
          color={[100, 150, 200]}
          position={[0]}
          isSelected={false}
          hasValue={false}
          onClick={onClick}
        />
      );
      
      let card = screen.getByRole('button');
      expect(card).not.toHaveClass('node-card--selected');
      
      rerender(
        <NodeCard
          text="node"
          color={[100, 150, 200]}
          position={[0]}
          isSelected={true}
          hasValue={false}
          onClick={onClick}
        />
      );
      
      card = screen.getByRole('button');
      expect(card).toHaveClass('node-card--selected');
    });

    it('position propsを保持している', () => {
      const onClick = vi.fn();
      const position = [0, 1, 2];
      
      render(
        <NodeCard
          text="node"
          color={[100, 100, 100]}
          position={position}
          isSelected={false}
          hasValue={false}
          onClick={onClick}
        />
      );
      
      const card = screen.getByRole('button');
      expect(card).toBeInTheDocument();
      // positionは内部で保持され、clickハンドラで使用される
    });
  });

  describe('クリックイベントハンドリング (Task 2.2)', () => {
    it('クリック時にonClickコールバックがpositionとともに呼び出される', async () => {
      const onClick = vi.fn();
      const position = [0, 2];
      const user = userEvent.setup();
      
      render(
        <NodeCard
          text="clickable"
          color={[50, 100, 150]}
          position={position}
          isSelected={false}
          hasValue={false}
          onClick={onClick}
        />
      );
      
      const card = screen.getByRole('button');
      await user.click(card);
      
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(onClick).toHaveBeenCalledWith(position, card);
    });

    it('クリック時にonClickコールバックにcardElement（HTMLElement）が渡される (Task 4.1)', async () => {
      const onClick = vi.fn();
      const position = [0, 2];
      const user = userEvent.setup();
      
      render(
        <NodeCard
          text="clickable"
          color={[50, 100, 150]}
          position={position}
          isSelected={false}
          hasValue={false}
          onClick={onClick}
        />
      );
      
      const card = screen.getByRole('button');
      await user.click(card);
      
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(onClick).toHaveBeenCalledWith(position, expect.any(HTMLElement));
      
      // 第2引数がbutton要素自体であることを確認
      const [, cardElement] = onClick.mock.calls[0];
      expect(cardElement).toBe(card);
      expect(cardElement.tagName).toBe('BUTTON');
    });

    it('role="button"とaria-labelが設定されている', () => {
      const onClick = vi.fn();
      
      render(
        <NodeCard
          text="accessible-node"
          color={[200, 200, 200]}
          position={[0]}
          isSelected={false}
          hasValue={false}
          onClick={onClick}
        />
      );
      
      const card = screen.getByRole('button');
      expect(card).toHaveAttribute('aria-label');
    });

    it('Enterキーでもクリックイベントが発火する', async () => {
      const onClick = vi.fn();
      const position = [1];
      const user = userEvent.setup();
      
      render(
        <NodeCard
          text="keyboard-node"
          color={[100, 100, 100]}
          position={position}
          isSelected={false}
          hasValue={false}
          onClick={onClick}
        />
      );
      
      const card = screen.getByRole('button');
      card.focus();
      await user.keyboard('{Enter}');
      
      expect(onClick).toHaveBeenCalledWith(position, card);
    });

    it('Spaceキーでもクリックイベントが発火する', async () => {
      const onClick = vi.fn();
      const position = [2];
      const user = userEvent.setup();
      
      render(
        <NodeCard
          text="keyboard-node"
          color={[100, 100, 100]}
          position={position}
          isSelected={false}
          hasValue={false}
          onClick={onClick}
        />
      );
      
      const card = screen.getByRole('button');
      card.focus();
      await user.keyboard(' ');
      
      expect(onClick).toHaveBeenCalledWith(position, card);
    });
  });

  describe('ValueInput統合 (Task 2.3)', () => {
    it('hasValue=trueの場合にValueInputが表示される', () => {
      const onClick = vi.fn();
      const onValueChange = vi.fn();
      const schema = z.string();
      
      render(
        <NodeCard
          text="value-node"
          color={[150, 150, 150]}
          position={[0]}
          isSelected={false}
          hasValue={true}
          value="initial"
          valueSchema={schema}
          onClick={onClick}
          onValueChange={onValueChange}
        />
      );
      
      const input = screen.getByRole('textbox');
      expect(input).toBeInTheDocument();
      expect(input).toHaveValue('initial');
    });

    it('hasValue=falseの場合にValueInputが表示されない', () => {
      const onClick = vi.fn();
      
      render(
        <NodeCard
          text="no-value-node"
          color={[150, 150, 150]}
          position={[0]}
          isSelected={false}
          hasValue={false}
          onClick={onClick}
        />
      );
      
      const input = screen.queryByRole('textbox');
      expect(input).not.toBeInTheDocument();
    });

    it('ValueInput内のクリックではonClickが呼び出されない (Task 4.2)', async () => {
      const onClick = vi.fn();
      const onValueChange = vi.fn();
      const position = [0, 1];
      const schema = z.string();
      const user = userEvent.setup();
      
      render(
        <NodeCard
          text="editable-node"
          color={[100, 100, 100]}
          position={position}
          isSelected={false}
          hasValue={true}
          value="test"
          valueSchema={schema}
          onClick={onClick}
          onValueChange={onValueChange}
        />
      );
      
      const input = screen.getByRole('textbox');
      
      // ValueInput内をクリック
      await user.click(input);
      
      // onClickは呼び出されない
      expect(onClick).not.toHaveBeenCalled();
    });

    it('ValueInput以外の領域のクリックではonClickが呼び出される (Task 4.2)', async () => {
      const onClick = vi.fn();
      const onValueChange = vi.fn();
      const position = [0, 1];
      const schema = z.string();
      const user = userEvent.setup();
      
      render(
        <NodeCard
          text="editable-node"
          color={[100, 100, 100]}
          position={position}
          isSelected={false}
          hasValue={true}
          value="test"
          valueSchema={schema}
          onClick={onClick}
          onValueChange={onValueChange}
        />
      );
      
      // テキスト部分をクリック（ValueInputではない）
      const textElement = screen.getByText('editable-node');
      await user.click(textElement);
      
      // onClickは呼び出される
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(onClick).toHaveBeenCalledWith(position, expect.any(HTMLElement));
    });

    it('値変更時にonValueChangeがpositionとともに呼び出される', async () => {
      const onClick = vi.fn();
      const onValueChange = vi.fn();
      const position = [0, 1];
      const schema = z.string().min(3);
      const user = userEvent.setup();
      
      render(
        <NodeCard
          text="editable-node"
          color={[100, 100, 100]}
          position={position}
          isSelected={false}
          hasValue={true}
          value=""
          valueSchema={schema}
          onClick={onClick}
          onValueChange={onValueChange}
        />
      );
      
      const input = screen.getByRole('textbox');
      await user.clear(input);
      await user.type(input, 'abc');
      
      expect(onValueChange).toHaveBeenCalled();
      // positionが正しく渡されることを確認
      const lastCall = onValueChange.mock.calls[onValueChange.mock.calls.length - 1];
      expect(lastCall[0]).toEqual(position);
      expect(lastCall[1]).toBe('abc');
    });
  });

  describe('スタイリング (Task 2.4)', () => {
    it('node-cardクラスが適用されている', () => {
      const onClick = vi.fn();
      
      render(
        <NodeCard
          text="styled-node"
          color={[180, 180, 180]}
          position={[0]}
          isSelected={false}
          hasValue={false}
          onClick={onClick}
        />
      );
      
      const card = screen.getByRole('button');
      expect(card).toHaveClass('node-card');
    });

    it('カード単位での表示が可能な構造になっている', () => {
      const onClick = vi.fn();
      
      render(
        <NodeCard
          text="inline-node"
          color={[120, 120, 120]}
          position={[0]}
          isSelected={false}
          hasValue={false}
          onClick={onClick}
        />
      );
      
      const card = screen.getByRole('button');
      const styles = window.getComputedStyle(card);
      // inline-blockまたはflex itemとして表示可能
      expect(['inline-block', 'inline-flex', 'flex'].some(
        display => styles.display.includes(display) || styles.display === display
      )).toBe(true);
    });
  });

  describe('Boolean型ノード統合 (Task 7.1)', () => {
    it('boolean型スキーマでトグルボタンが表示される', () => {
      const onClick = vi.fn();
      const onValueChange = vi.fn();
      const schema = z.boolean();
      
      render(
        <NodeCard
          text="boolean-node"
          color={[100, 200, 100]}
          position={[0, 1]}
          isSelected={false}
          hasValue={true}
          value={true}
          valueSchema={schema}
          onClick={onClick}
          onValueChange={onValueChange}
        />
      );
      
      // トグルボタン（role="switch"）が表示される
      const toggle = screen.getByRole('switch');
      expect(toggle).toBeInTheDocument();
      expect(toggle).toHaveTextContent('True');
    });

    it('boolean型の値変更がNodeCardを通じて伝播される', async () => {
      const onClick = vi.fn();
      const onValueChange = vi.fn();
      const position = [0, 2];
      const schema = z.boolean();
      const user = userEvent.setup();
      
      render(
        <NodeCard
          text="boolean-node"
          color={[100, 200, 100]}
          position={position}
          isSelected={false}
          hasValue={true}
          value={true}
          valueSchema={schema}
          onClick={onClick}
          onValueChange={onValueChange}
        />
      );
      
      const toggle = screen.getByRole('switch');
      
      // トグルボタンをクリック
      await user.click(toggle);
      
      // onValueChangeがpositionと新しい値（false）で呼ばれる
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange).toHaveBeenCalledWith(position, false);
    });

    it('boolean型トグルボタンのクリックでNodeCardのonClickは呼ばれない', async () => {
      const onClick = vi.fn();
      const onValueChange = vi.fn();
      const schema = z.boolean();
      const user = userEvent.setup();
      
      render(
        <NodeCard
          text="boolean-node"
          color={[100, 200, 100]}
          position={[0]}
          isSelected={false}
          hasValue={true}
          value={false}
          valueSchema={schema}
          onClick={onClick}
          onValueChange={onValueChange}
        />
      );
      
      const toggle = screen.getByRole('switch');
      
      // トグルボタンをクリック
      await user.click(toggle);
      
      // NodeCardのonClickは呼ばれない（ValueInput内のクリックとして扱われる）
      expect(onClick).not.toHaveBeenCalled();
      
      // 値変更のみ伝播される
      expect(onValueChange).toHaveBeenCalledWith([0], true);
    });

    it('boolean型で初期値falseのトグルボタンが正しく表示される', () => {
      const onClick = vi.fn();
      const onValueChange = vi.fn();
      const schema = z.boolean();
      
      render(
        <NodeCard
          text="boolean-false-node"
          color={[200, 100, 100]}
          position={[1]}
          isSelected={false}
          hasValue={true}
          value={false}
          valueSchema={schema}
          onClick={onClick}
          onValueChange={onValueChange}
        />
      );
      
      const toggle = screen.getByRole('switch');
      expect(toggle).toHaveTextContent('False');
      expect(toggle).toHaveAttribute('aria-checked', 'false');
      expect(toggle).toHaveClass('boolean-toggle--false');
    });
  });

  describe('日付型ノード統合 (Task 7.1)', () => {
    it('date型スキーマで日付入力が表示される', () => {
      const onClick = vi.fn();
      const onValueChange = vi.fn();
      const schema = z.date();
      const testDate = new Date('2025-11-24');
      
      const { container } = render(
        <NodeCard
          text="date-node"
          color={[100, 100, 200]}
          position={[0, 1]}
          isSelected={false}
          hasValue={true}
          value={testDate}
          valueSchema={schema}
          onClick={onClick}
          onValueChange={onValueChange}
        />
      );
      
      // input type="date"が表示される
      const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement;
      expect(dateInput).toBeInTheDocument();
      expect(dateInput.value).toBe('2025-11-24');
    });

    it('date型の値変更がNodeCardを通じて伝播される', () => {
      const onClick = vi.fn();
      const onValueChange = vi.fn();
      const position = [1, 2];
      const schema = z.date();
      const testDate = new Date('2025-11-24');
      
      const { container } = render(
        <NodeCard
          text="date-node"
          color={[100, 100, 200]}
          position={position}
          isSelected={false}
          hasValue={true}
          value={testDate}
          valueSchema={schema}
          onClick={onClick}
          onValueChange={onValueChange}
        />
      );
      
      const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement;
      
      // 日付を変更
      const changeEvent = new Event('change', { bubbles: true });
      Object.defineProperty(dateInput, 'value', { value: '2025-12-25', writable: true });
      dateInput.dispatchEvent(changeEvent);
      
      // onValueChangeがpositionと新しいDateオブジェクトで呼ばれる
      expect(onValueChange).toHaveBeenCalledTimes(1);
      const [calledPosition, calledValue] = onValueChange.mock.calls[0];
      expect(calledPosition).toEqual(position);
      expect(calledValue).toBeInstanceOf(Date);
      expect((calledValue as Date).toISOString().split('T')[0]).toBe('2025-12-25');
    });

    it('date型入力のクリックでNodeCardのonClickは呼ばれない', async () => {
      const onClick = vi.fn();
      const onValueChange = vi.fn();
      const schema = z.date();
      const testDate = new Date('2025-11-24');
      const user = userEvent.setup();
      
      const { container } = render(
        <NodeCard
          text="date-node"
          color={[100, 100, 200]}
          position={[0]}
          isSelected={false}
          hasValue={true}
          value={testDate}
          valueSchema={schema}
          onClick={onClick}
          onValueChange={onValueChange}
        />
      );
      
      const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement;
      
      // 日付入力をクリック
      await user.click(dateInput);
      
      // NodeCardのonClickは呼ばれない（ValueInput内のクリックとして扱われる）
      expect(onClick).not.toHaveBeenCalled();
    });

    it('date型でoptional値（undefined）が正しく処理される', () => {
      const onClick = vi.fn();
      const onValueChange = vi.fn();
      const schema = z.date().optional();
      
      const { container } = render(
        <NodeCard
          text="optional-date-node"
          color={[150, 150, 200]}
          position={[0]}
          isSelected={false}
          hasValue={true}
          value={undefined}
          valueSchema={schema}
          onClick={onClick}
          onValueChange={onValueChange}
        />
      );
      
      const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement;
      expect(dateInput).toBeInTheDocument();
      expect(dateInput.value).toBe(''); // undefinedは空文字列として表示
    });
  });
});
