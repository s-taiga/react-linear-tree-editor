import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as z from 'zod';
import { ValueInput } from './ValueInput';

describe('ValueInput', () => {
  describe('基本レンダリング (Task 1.1)', () => {
    it('input要素をレンダリングする', async () => {
      const schema = z.string();
      const onValueChange = vi.fn();
      
      render(
        <ValueInput 
          value="" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = screen.getByRole('textbox');
      expect(input).toBeInTheDocument();
    });

    it('value propsの値を表示する', () => {
      const schema = z.string();
      const onValueChange = vi.fn();
      
      render(
        <ValueInput 
          value="test value" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = screen.getByRole('textbox') as HTMLInputElement;
      expect(input.value).toBe('test value');
    });

    it('最小幅が設定されている', () => {
      const schema = z.string();
      const onValueChange = vi.fn();
      
      render(
        <ValueInput 
          value="" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = screen.getByRole('textbox') as HTMLInputElement;
      const styles = window.getComputedStyle(input);
      expect(styles.minWidth).toBeTruthy();
    });

    it('入力内容に応じて幅が動的に調整される', () => {
      const schema = z.string();
      const onValueChange = vi.fn();
      
      render(
        <ValueInput 
          value="short" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = screen.getByRole('textbox') as HTMLInputElement;
      const styles = window.getComputedStyle(input);
      // ch単位で幅が設定されていることを確認
      expect(styles.width).toMatch(/ch/);
    });
  });

  describe('リアルタイム検証 (Task 1.2)', () => {
    it('onChange時にZodスキーマで検証を実行する', async () => {
      const schema = z.string().min(3);
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      
      render(
        <ValueInput 
          value="" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = screen.getByRole('textbox');
      
      // 無効な値を入力（3文字未満）
      await user.type(input, 'ab');
      
      // コールバックは呼ばれない（無効な値）
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('検証成功時にonValueChangeコールバックを呼び出す', async () => {
      const schema = z.string().min(3);
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      
      render(
        <ValueInput 
          value="" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = screen.getByRole('textbox');
      
      // 有効な値を入力（3文字以上）
      await user.clear(input);
      await user.type(input, 'abc');
      
      // コールバックが呼ばれる（有効な値）
      expect(onValueChange).toHaveBeenCalled();
      expect(onValueChange).toHaveBeenCalledWith('abc');
    });

    it('検証失敗時に背景色がエラー状態になる', async () => {
      const schema = z.string().min(3);
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      
      render(
        <ValueInput 
          value="" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = screen.getByRole('textbox');
      
      // 無効な値を入力
      await user.type(input, 'ab');
      
      // value-input--invalidクラスが適用される
      expect(input).toHaveClass('value-input--invalid');
    });

    it('検証成功時に背景色が成功状態になる', async () => {
      const schema = z.string().min(3);
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      
      render(
        <ValueInput 
          value="" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = screen.getByRole('textbox');
      
      // 有効な値を入力
      await user.clear(input);
      await user.type(input, 'abc');
      
      // value-input--validクラスが適用される
      expect(input).toHaveClass('value-input--valid');
    });

    it('初期状態（入力前）は中立状態の背景色になる', () => {
      const schema = z.string();
      const onValueChange = vi.fn();
      
      render(
        <ValueInput 
          value="" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = screen.getByRole('textbox');
      
      // value-input--invalidとvalue-input--validクラスが適用されていない
      expect(input).not.toHaveClass('value-input--invalid');
      expect(input).not.toHaveClass('value-input--valid');
    });
  });

  describe('アクセシビリティ (Task 1.3)', () => {
    it('aria-invalid属性が検証状態に応じて設定される', async () => {
      const schema = z.string().min(3);
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      
      render(
        <ValueInput 
          value="" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = screen.getByRole('textbox');
      
      // 無効な値を入力
      await user.type(input, 'ab');
      expect(input).toHaveAttribute('aria-invalid', 'true');
      
      // 有効な値に修正
      await user.clear(input);
      await user.type(input, 'abc');
      expect(input).toHaveAttribute('aria-invalid', 'false');
    });
  });

  describe('数値型の検証', () => {
    it('数値スキーマで検証が機能する', async () => {
      const schema = z.number().min(0).max(100);
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      
      render(
        <ValueInput 
          value={0} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = screen.getByRole('spinbutton'); // number型はspinbutton
      
      // 有効な数値を入力
      await user.clear(input);
      await user.type(input, '50');
      
      expect(onValueChange).toHaveBeenCalledWith(50);
    });

    it('範囲外の数値は無効として扱う', async () => {
      const schema = z.number().min(0).max(100);
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      
      render(
        <ValueInput 
          value={0} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = screen.getByRole('spinbutton'); // number型はspinbutton
      
      // 範囲外の数値を入力
      await user.clear(input);
      await user.type(input, '150');
      
      // コールバックは呼ばれない
      expect(onValueChange).not.toHaveBeenCalledWith(150);
      expect(input).toHaveClass('value-input--invalid');
    });
  });

  describe('data属性 (Task 3.1)', () => {
    it('ラッパー要素にdata-interactive-input属性が付与されている', () => {
      const schema = z.string();
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value="test" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      // ラッパー要素（data属性を持つ要素）が存在する
      const wrapper = container.querySelector('[data-interactive-input]');
      expect(wrapper).toBeInTheDocument();
      expect(wrapper).toHaveAttribute('data-interactive-input', 'true');
    });

    it('data属性を持つ要素がinput要素を含む', () => {
      const schema = z.string();
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value="test" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const wrapper = container.querySelector('[data-interactive-input]');
      const input = screen.getByRole('textbox');
      
      // ラッパーがinputを含んでいる
      expect(wrapper).toContainElement(input);
    });

    it('既存の値入力機能が正常に動作する', async () => {
      const schema = z.string();
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      
      render(
        <ValueInput 
          value="" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = screen.getByRole('textbox');
      await user.type(input, 'hello');
      
      // data属性追加後も既存機能が動作する
      expect(onValueChange).toHaveBeenCalledWith('hello');
    });
  });

  describe('型判別ロジック (Task 2.1)', () => {
    it('ZodStringスキーマでinput type="text"がレンダリングされる', () => {
      const schema = z.string();
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value="test" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="text"]');
      expect(input).toBeInTheDocument();
    });

    it('ZodNumberスキーマでinput type="number"がレンダリングされる', () => {
      const schema = z.number();
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value={42} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="number"]');
      expect(input).toBeInTheDocument();
    });

    it('ZodBooleanスキーマでbutton要素がレンダリングされる', () => {
      const schema = z.boolean();
      const onValueChange = vi.fn();
      
      render(
        <ValueInput 
          value={true} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const button = screen.getByRole('switch');
      expect(button).toBeInTheDocument();
    });

    it('ZodDateスキーマでinput type="date"がレンダリングされる', () => {
      const schema = z.date();
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value={new Date('2025-11-24')} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="date"]');
      expect(input).toBeInTheDocument();
    });

    it('未サポート型（ZodEnum）でtext入力にフォールバックする', () => {
      const schema = z.enum(['option1', 'option2']);
      const onValueChange = vi.fn();
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      const { container } = render(
        <ValueInput 
          value="option1" 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      // text入力にフォールバック
      const input = container.querySelector('input[type="text"]');
      expect(input).toBeInTheDocument();
      
      // 警告ログが出力される
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining('Unsupported schema type')
      );
      
      consoleWarnSpy.mockRestore();
    });
  });

  describe('Boolean型トグルボタン (Task 3.1)', () => {
    it('初期値trueでボタンラベルが"True"になる', () => {
      const schema = z.boolean();
      const onValueChange = vi.fn();
      
      render(
        <ValueInput 
          value={true} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const button = screen.getByRole('switch');
      expect(button).toHaveTextContent('True');
    });

    it('初期値falseでボタンラベルが"False"になる', () => {
      const schema = z.boolean();
      const onValueChange = vi.fn();
      
      render(
        <ValueInput 
          value={false} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const button = screen.getByRole('switch');
      expect(button).toHaveTextContent('False');
    });

    it('初期値trueでboolean-toggle--trueクラスが適用される（緑背景）', () => {
      const schema = z.boolean();
      const onValueChange = vi.fn();
      
      render(
        <ValueInput 
          value={true} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const button = screen.getByRole('switch');
      expect(button).toHaveClass('boolean-toggle--true');
    });

    it('初期値falseでboolean-toggle--falseクラスが適用される（赤背景）', () => {
      const schema = z.boolean();
      const onValueChange = vi.fn();
      
      render(
        <ValueInput 
          value={false} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const button = screen.getByRole('switch');
      expect(button).toHaveClass('boolean-toggle--false');
    });

    it('クリック時に値が反転する（true → false）', async () => {
      const schema = z.boolean();
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      
      render(
        <ValueInput 
          value={true} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const button = screen.getByRole('switch');
      await user.click(button);
      
      // onValueChangeが反転後の値（false）で呼ばれる
      expect(onValueChange).toHaveBeenCalledWith(false);
    });

    it('クリック時に値が反転する（false → true）', async () => {
      const schema = z.boolean();
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      
      render(
        <ValueInput 
          value={false} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const button = screen.getByRole('switch');
      await user.click(button);
      
      // onValueChangeが反転後の値（true）で呼ばれる
      expect(onValueChange).toHaveBeenCalledWith(true);
    });

    it('aria-checked属性が値に応じて設定される（true）', () => {
      const schema = z.boolean();
      const onValueChange = vi.fn();
      
      render(
        <ValueInput 
          value={true} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const button = screen.getByRole('switch');
      expect(button).toHaveAttribute('aria-checked', 'true');
    });

    it('aria-checked属性が値に応じて設定される（false）', () => {
      const schema = z.boolean();
      const onValueChange = vi.fn();
      
      render(
        <ValueInput 
          value={false} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const button = screen.getByRole('switch');
      expect(button).toHaveAttribute('aria-checked', 'false');
    });

    it('Spaceキー押下でトグルが動作する', async () => {
      const schema = z.boolean();
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      
      render(
        <ValueInput 
          value={true} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const button = screen.getByRole('switch');
      button.focus();
      await user.keyboard(' '); // Space key
      
      expect(onValueChange).toHaveBeenCalledWith(false);
    });

    it('Enterキー押下でトグルが動作する', async () => {
      const schema = z.boolean();
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      
      render(
        <ValueInput 
          value={false} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const button = screen.getByRole('switch');
      button.focus();
      await user.keyboard('{Enter}');
      
      expect(onValueChange).toHaveBeenCalledWith(true);
    });

    it('validationStateが常にvalidである（boolean型は検証失敗なし）', async () => {
      const schema = z.boolean();
      const onValueChange = vi.fn();
      const user = userEvent.setup();
      
      render(
        <ValueInput 
          value={true} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const button = screen.getByRole('switch');
      
      // トグル後もvalidationStateはvalidのまま（エラー状態にならない）
      await user.click(button);
      
      // boolean型は常に有効な値なので、validationStateは常にvalid
      // （視覚的には、エラー背景色が適用されていないことで確認）
      expect(button).not.toHaveClass('value-input--invalid');
      expect(onValueChange).toHaveBeenCalled(); // 検証成功時のみ呼ばれる
    });
  });

  describe('日付型入力 (Task 4.1)', () => {
    it('初期値DateオブジェクトがYYYY-MM-DD形式に変換される', () => {
      const schema = z.date();
      const onValueChange = vi.fn();
      const testDate = new Date('2025-11-24');
      
      const { container } = render(
        <ValueInput 
          value={testDate} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="date"]') as HTMLInputElement;
      expect(input).toBeInTheDocument();
      expect(input.value).toBe('2025-11-24');
    });

    it('日付選択時にYYYY-MM-DD文字列がDateオブジェクトに変換される', () => {
      const schema = z.date();
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value={new Date('2025-11-24')} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="date"]') as HTMLInputElement;
      
      // fireEventを使用して日付を変更
      fireEvent.change(input, { target: { value: '2025-12-25' } });
      
      // onValueChangeがDateオブジェクトで呼ばれる
      expect(onValueChange).toHaveBeenCalled();
      const calledValue = onValueChange.mock.calls[0][0];
      expect(calledValue).toBeInstanceOf(Date);
      expect(calledValue.toISOString().split('T')[0]).toBe('2025-12-25');
    });

    it('空値（空文字列）選択時にonValueChangeがundefinedで呼ばれる', () => {
      const schema = z.date().optional();
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value={new Date('2025-11-24')} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="date"]') as HTMLInputElement;
      
      // fireEventを使用して日付をクリア
      fireEvent.change(input, { target: { value: '' } });
      
      // onValueChangeがundefinedで呼ばれる
      expect(onValueChange).toHaveBeenCalledWith(undefined);
    });

    it('aria-label属性が設定される', () => {
      const schema = z.date();
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value={new Date('2025-11-24')} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="date"]') as HTMLInputElement;
      expect(input).toHaveAttribute('aria-label');
    });

    it('固定幅が適用される（動的幅調整なし）', () => {
      const schema = z.date();
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value={new Date('2025-11-24')} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="date"]') as HTMLInputElement;
      const styles = window.getComputedStyle(input);
      
      // ch単位の動的幅ではなく、固定幅が適用されている
      expect(styles.width).not.toMatch(/ch/);
    });
  });

  describe('日付型CSSスタイル (Task 4.3)', () => {
    it('固定幅150pxが適用される', () => {
      const schema = z.date();
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value={new Date('2025-11-24')} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="date"]') as HTMLInputElement;
      
      // 固定幅150pxが適用される
      expect(input).toHaveClass('date-input');
      const styles = window.getComputedStyle(input);
      expect(styles.width).toBe('150px');
    });

    it('フォーカスインジケーターが適用される', () => {
      const schema = z.date();
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value={new Date('2025-11-24')} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="date"]') as HTMLInputElement;
      
      // フォーカス時にアウトラインが表示される
      input.focus();
      const styles = window.getComputedStyle(input);
      expect(styles.outline).toContain('solid');
    });

    it('検証状態に応じたクラスが適用される', () => {
      const schema = z.date().min(new Date('2025-01-01'));
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value={new Date('2025-11-24')} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="date"]') as HTMLInputElement;
      
      // 初期状態は中立
      expect(input).toHaveClass('value-input--neutral');
      
      // 無効な日付入力でinvalidクラス
      fireEvent.change(input, { target: { value: '2024-12-31' } });
      expect(input).toHaveClass('value-input--invalid');
    });
  });

  describe('日付型検証とエラー処理 (Task 4.2)', () => {
    it('無効な日付でvalidationStateがinvalidになる', () => {
      const schema = z.date().min(new Date('2025-01-01'));
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value={new Date('2025-11-24')} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="date"]') as HTMLInputElement;
      
      // 最小日付より前の日付を入力（検証失敗）
      fireEvent.change(input, { target: { value: '2024-12-31' } });
      
      // validationStateがinvalidになる
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveClass('value-input--invalid');
    });

    it('検証失敗時にonValueChangeが呼ばれない', () => {
      const schema = z.date().max(new Date('2025-12-31'));
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value={new Date('2025-11-24')} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="date"]') as HTMLInputElement;
      
      // 最大日付より後の日付を入力（検証失敗）
      fireEvent.change(input, { target: { value: '2026-01-01' } });
      
      // onValueChangeが呼ばれない
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('検証成功時にonValueChangeが呼ばれる', () => {
      const schema = z.date().min(new Date('2025-01-01')).max(new Date('2025-12-31'));
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value={new Date('2025-11-24')} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="date"]') as HTMLInputElement;
      
      // 範囲内の日付を入力（検証成功）
      fireEvent.change(input, { target: { value: '2025-06-15' } });
      
      // onValueChangeが呼ばれる
      expect(onValueChange).toHaveBeenCalledTimes(1);
      const calledValue = onValueChange.mock.calls[0][0];
      expect(calledValue).toBeInstanceOf(Date);
    });

    it('空値（クリア）時にoptionalスキーマで検証成功する', () => {
      const schema = z.date().optional();
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value={new Date('2025-11-24')} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="date"]') as HTMLInputElement;
      
      // 空値を入力
      fireEvent.change(input, { target: { value: '' } });
      
      // onValueChangeがundefinedで呼ばれる（検証成功）
      expect(onValueChange).toHaveBeenCalledWith(undefined);
      expect(input).toHaveAttribute('aria-invalid', 'false');
    });

    it('空値が必須スキーマで検証失敗する', () => {
      const schema = z.date(); // required
      const onValueChange = vi.fn();
      
      const { container } = render(
        <ValueInput 
          value={new Date('2025-11-24')} 
          schema={schema} 
          onValueChange={onValueChange} 
        />
      );
      
      const input = container.querySelector('input[type="date"]') as HTMLInputElement;
      
      // 空値を入力（必須フィールドで検証失敗）
      fireEvent.change(input, { target: { value: '' } });
      
      // onValueChangeが呼ばれない
      expect(onValueChange).not.toHaveBeenCalled();
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });
  });
});
