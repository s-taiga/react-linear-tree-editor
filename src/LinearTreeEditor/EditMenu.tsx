import React, { useEffect, useRef } from 'react';
import type { TreeSpec } from './util';
import './EditMenu.css';

export type TreePos = number[];
export type MenuMode = 'replace' | 'insert' | 'delete';

export interface EditMenuProps {
  isOpen: boolean;
  position: TreePos | null;
  mode: MenuMode | null;
  availableSpecs: TreeSpec[];
  onModeSelect: (mode: MenuMode) => void;
  onSelect: (spec: TreeSpec | null) => void;
  onClose: () => void;
}

export const EditMenu: React.FC<EditMenuProps> = ({
  isOpen,
  mode,
  availableSpecs,
  onModeSelect,
  onSelect,
  onClose,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  // メニュー外クリック検出
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    // 少し遅延させてメニュー開閉のクリックイベントと競合しないようにする
    const timeoutId = setTimeout(() => {
      document.addEventListener('click', handleClickOutside);
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener('click', handleClickOutside);
    };
  }, [isOpen, onClose]);

  // Escapeキー検出
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleModeSelect = (selectedMode: MenuMode) => {
    if (selectedMode === 'delete') {
      // 削除は即実行（プレースホルダーに置換）
      onSelect(null);
    } else {
      onModeSelect(selectedMode);
    }
  };

  const handleSpecSelect = (spec: TreeSpec) => {
    onSelect(spec);
  };

  return (
    <div
      ref={menuRef}
      className="edit-menu"
      role="menu"
      aria-expanded="true"
    >
      {mode === null ? (
        // モード選択メニュー
        <>
          <button
            className="edit-menu__option"
            onClick={() => handleModeSelect('replace')}
            role="menuitem"
          >
            置換
          </button>
          <button
            className="edit-menu__option"
            onClick={() => handleModeSelect('insert')}
            role="menuitem"
          >
            挿入
          </button>
          <button
            className="edit-menu__option"
            onClick={() => handleModeSelect('delete')}
            role="menuitem"
          >
            削除
          </button>
        </>
      ) : (
        // ノードタイプ選択メニュー
        <>
          {availableSpecs.map((spec, index) => (
            <button
              key={`${spec.type}-${spec.name}-${index}`}
              className="edit-menu__option"
              onClick={() => handleSpecSelect(spec)}
              role="menuitem"
            >
              {spec.name}
            </button>
          ))}
        </>
      )}
    </div>
  );
};
