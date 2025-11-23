import React, { useState, useEffect } from 'react';
import * as z from 'zod';
import './ValueInput.css';

export type ValidationState = 'valid' | 'invalid' | 'neutral';

export interface ValueInputProps {
  value: unknown;
  schema: z.ZodType;
  onValueChange: (value: unknown) => void;
}

const MIN_WIDTH_CH = 3;

export function ValueInput({ value, schema, onValueChange }: ValueInputProps) {
  const [inputValue, setInputValue] = useState(String(value ?? ''));
  const [validationState, setValidationState] = useState<ValidationState>('neutral');

  // Sync with external value prop changes
  useEffect(() => {
    setInputValue(String(value ?? ''));
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);

    // Parse the value based on schema type
    let parsedValue: unknown = newValue;
    
    // If schema is ZodNumber, try to parse as number
    if (schema instanceof z.ZodNumber) {
      const numValue = Number(newValue);
      if (!isNaN(numValue) && newValue !== '') {
        parsedValue = numValue;
      }
    }

    // Validate with Zod schema
    const result = schema.safeParse(parsedValue);

    if (result.success) {
      setValidationState('valid');
      onValueChange(result.data);
    } else {
      setValidationState('invalid');
      // Do not call onValueChange for invalid values
    }
  };

  // Calculate dynamic width based on content length
  const width = Math.max(MIN_WIDTH_CH, inputValue.length || 1);
  const widthStyle = `${width}ch`;

  // Apply CSS classes based on validation state
  const className = [
    'value-input',
    validationState === 'valid' && 'value-input--valid',
    validationState === 'invalid' && 'value-input--invalid',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div data-interactive-input="true" className="value-input-wrapper">
      <input
        type="text"
        className={className}
        value={inputValue}
        onChange={handleChange}
        style={{
          minWidth: `${MIN_WIDTH_CH}ch`,
          width: widthStyle,
        }}
        aria-invalid={validationState === 'invalid'}
      />
    </div>
  );
}
