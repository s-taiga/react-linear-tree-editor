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
  onClick: (pos: TreePos) => void;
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
  const handleClick = () => {
    onClick(position);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick(position);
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
