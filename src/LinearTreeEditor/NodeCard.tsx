import React from 'react';
import * as z from 'zod';
import { ValueInput } from './ValueInput';
import './NodeCard.css';

export type TreePos = number[];

export interface NodeCardProps {
  text: string;
  color: [number, number, number]; // RGB
  position: TreePos;
  isSelected: boolean;
  hasValue: boolean;
  value?: unknown;
  valueSchema?: z.ZodType;
  onClick: (pos: TreePos, cardElement: HTMLElement) => void; // Task 4.1: cardElement追加
  onValueChange?: (pos: TreePos, value: unknown) => void;
}

export const NodeCard = React.memo<NodeCardProps>(({
  text,
  color,
  position,
  isSelected,
  hasValue,
  value,
  valueSchema,
  onClick,
  onValueChange,
}) => {
  // Task 4.2: クリックイベントハンドラ - ValueInput内のクリックをフィルタリング
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const target = e.target as HTMLElement;
    
    // ValueInput（data-interactive-input属性を持つ要素）またはその子要素からのクリックを除外
    // closest()を使用することで、ValueInput内のネストした要素からのクリックも検出可能
    if (target.closest('[data-interactive-input]')) {
      return; // 早期リターン: onClickを呼び出さない
    }
    
    // ValueInput以外の領域のクリック: onClickを呼び出す
    onClick(position, e.currentTarget);
  };

  // Task 4.2: キーボードイベントハンドラ - 常にonClickを呼び出す（フィルタリングなし）
  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick(position, e.currentTarget);
    }
  };

  const handleValueChange = (newValue: unknown) => {
    onValueChange?.(position, newValue);
  };

  const [r, g, b] = color;
  const backgroundColor = `rgb(${r}, ${g}, ${b})`;

  const className = `node-card ${isSelected ? 'node-card--selected' : ''}`.trim();

  return (
    <button
      className={className}
      style={{ backgroundColor }}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`Node: ${text}`}
      type="button"
      data-position={JSON.stringify(position)}
    >
      <span className="node-card__text">{text}</span>
      {hasValue && valueSchema && (
        <ValueInput
          value={value}
          schema={valueSchema}
          onValueChange={handleValueChange}
        />
      )}
    </button>
  );
});

NodeCard.displayName = 'NodeCard';
