import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EditMenu } from './EditMenu';
import type { TreeSpec } from './util';

describe('EditMenu', () => {
  const mockSpecs: TreeSpec[] = [
    { type: 'number', name: 'number', children: 0 },
    { type: 'add', name: '+', children: 2 },
    { type: 'multiply', name: '*', children: 2 },
  ];

  describe('メニューの基本表示 (Task 3.1)', () => {
    it('isOpen=falseの場合は何も表示しない', () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();

      const { container } = render(
        <EditMenu
          isOpen={false}
          position={null}
          mode={null}
          availableSpecs={[]}
          onModeSelect={onModeSelect}
          onSelect={onSelect}
          onClose={onClose}
        />
      );

      expect(container.firstChild).toBeNull();
    });

    it('isOpen=trueの場合はメニューが表示される', () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();

      render(
        <EditMenu
          isOpen={true}
          position={[0]}
          mode={null}
          availableSpecs={mockSpecs}
          onModeSelect={onModeSelect}
          onSelect={onSelect}
          onClose={onClose}
        />
      );

      const menu = screen.getByRole('menu');
      expect(menu).toBeInTheDocument();
    });

    it('role="menu"とaria-expanded属性が設定されている', () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();

      render(
        <EditMenu
          isOpen={true}
          position={[0]}
          mode={null}
          availableSpecs={mockSpecs}
          onModeSelect={onModeSelect}
          onSelect={onSelect}
          onClose={onClose}
        />
      );

      const menu = screen.getByRole('menu');
      expect(menu).toHaveAttribute('aria-expanded', 'true');
    });

    it('position: absoluteとz-indexが設定されている', () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();

      render(
        <EditMenu
          isOpen={true}
          position={[0]}
          mode={null}
          availableSpecs={mockSpecs}
          onModeSelect={onModeSelect}
          onSelect={onSelect}
          onClose={onClose}
        />
      );

      const menu = screen.getByRole('menu');
      const styles = window.getComputedStyle(menu);
      expect(styles.position).toBe('absolute');
      // jsdomではz-indexが文字列として返されるため、数値チェックではなく存在確認
      expect(menu.style.zIndex || styles.zIndex).toBeTruthy();
    });
  });

  describe('2段階メニューUI (Task 3.2)', () => {
    it('mode=nullの場合はモード選択メニューが表示される', () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();

      render(
        <EditMenu
          isOpen={true}
          position={[0]}
          mode={null}
          availableSpecs={mockSpecs}
          onModeSelect={onModeSelect}
          onSelect={onSelect}
          onClose={onClose}
        />
      );

      expect(screen.getByText(/置換/)).toBeInTheDocument();
      expect(screen.getByText(/挿入/)).toBeInTheDocument();
      expect(screen.getByText(/削除/)).toBeInTheDocument();
    });

    it('置換オプションをクリックするとonModeSelectが呼ばれる', async () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();
      const user = userEvent.setup();

      render(
        <EditMenu
          isOpen={true}
          position={[0]}
          mode={null}
          availableSpecs={mockSpecs}
          onModeSelect={onModeSelect}
          onSelect={onSelect}
          onClose={onClose}
        />
      );

      const replaceOption = screen.getByText(/置換/);
      await user.click(replaceOption);

      expect(onModeSelect).toHaveBeenCalledWith('replace');
    });

    it('挿入オプションをクリックするとonModeSelectが呼ばれる', async () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();
      const user = userEvent.setup();

      render(
        <EditMenu
          isOpen={true}
          position={[0]}
          mode={null}
          availableSpecs={mockSpecs}
          onModeSelect={onModeSelect}
          onSelect={onSelect}
          onClose={onClose}
        />
      );

      const insertOption = screen.getByText(/挿入/);
      await user.click(insertOption);

      expect(onModeSelect).toHaveBeenCalledWith('insert');
    });

    it('削除オプションをクリックするとonSelectが呼ばれる（削除は即実行）', async () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();
      const user = userEvent.setup();

      render(
        <EditMenu
          isOpen={true}
          position={[0]}
          mode={null}
          availableSpecs={mockSpecs}
          onModeSelect={onModeSelect}
          onSelect={onSelect}
          onClose={onClose}
        />
      );

      const deleteOption = screen.getByText(/削除/);
      await user.click(deleteOption);

      expect(onSelect).toHaveBeenCalledWith(null);
    });

    it('mode=replaceの場合はノードタイプ選択メニューが表示される', () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();

      render(
        <EditMenu
          isOpen={true}
          position={[0]}
          mode="replace"
          availableSpecs={mockSpecs}
          onModeSelect={onModeSelect}
          onSelect={onSelect}
          onClose={onClose}
        />
      );

      expect(screen.getByText('number')).toBeInTheDocument();
      expect(screen.getByText('+')).toBeInTheDocument();
      expect(screen.getByText('*')).toBeInTheDocument();
    });

    it('ノードタイプをクリックするとonSelectが呼ばれる', async () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();
      const user = userEvent.setup();

      render(
        <EditMenu
          isOpen={true}
          position={[0]}
          mode="replace"
          availableSpecs={mockSpecs}
          onModeSelect={onModeSelect}
          onSelect={onSelect}
          onClose={onClose}
        />
      );

      const numberOption = screen.getByText('number');
      await user.click(numberOption);

      expect(onSelect).toHaveBeenCalledWith(mockSpecs[0]);
    });
  });

  describe('メニュー外クリック検出 (Task 3.3)', () => {
    it('メニュー外をクリックするとonCloseが呼ばれる', async () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();
      const user = userEvent.setup();

      render(
        <div>
          <EditMenu
            isOpen={true}
            position={[0]}
            mode={null}
            availableSpecs={mockSpecs}
            onModeSelect={onModeSelect}
            onSelect={onSelect}
            onClose={onClose}
          />
          <div data-testid="outside">Outside</div>
        </div>
      );

      const outside = screen.getByTestId('outside');
      await user.click(outside);

      expect(onClose).toHaveBeenCalled();
    });

    it('メニュー内をクリックしてもonCloseは呼ばれない', async () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();
      const user = userEvent.setup();

      render(
        <EditMenu
          isOpen={true}
          position={[0]}
          mode={null}
          availableSpecs={mockSpecs}
          onModeSelect={onModeSelect}
          onSelect={onSelect}
          onClose={onClose}
        />
      );

      const menu = screen.getByRole('menu');
      await user.click(menu);

      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('スタイリングとアクセシビリティ (Task 3.4)', () => {
    it('edit-menuクラスが適用されている', () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();

      render(
        <EditMenu
          isOpen={true}
          position={[0]}
          mode={null}
          availableSpecs={mockSpecs}
          onModeSelect={onModeSelect}
          onSelect={onSelect}
          onClose={onClose}
        />
      );

      const menu = screen.getByRole('menu');
      expect(menu).toHaveClass('edit-menu');
    });

    it('メニューオプションにedit-menu__optionクラスが適用されている', () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();

      render(
        <EditMenu
          isOpen={true}
          position={[0]}
          mode={null}
          availableSpecs={mockSpecs}
          onModeSelect={onModeSelect}
          onSelect={onSelect}
          onClose={onClose}
        />
      );

      const replaceOption = screen.getByText(/置換/);
      expect(replaceOption).toHaveClass('edit-menu__option');
    });

    it('キーボードナビゲーション: Escapeでメニューが閉じる', async () => {
      const onModeSelect = vi.fn();
      const onSelect = vi.fn();
      const onClose = vi.fn();
      const user = userEvent.setup();

      render(
        <EditMenu
          isOpen={true}
          position={[0]}
          mode={null}
          availableSpecs={mockSpecs}
          onModeSelect={onModeSelect}
          onSelect={onSelect}
          onClose={onClose}
        />
      );

      await user.keyboard('{Escape}');

      expect(onClose).toHaveBeenCalled();
    });
  });
});
