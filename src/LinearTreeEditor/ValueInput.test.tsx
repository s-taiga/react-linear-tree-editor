import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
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
      
      const input = screen.getByRole('textbox');
      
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
      
      const input = screen.getByRole('textbox');
      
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
});
