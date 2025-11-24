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

  // Determine input type based on schema
  const getInputType = (): 'boolean' | 'date' | 'number' | 'text' => {
    // Unwrap ZodOptional to get the underlying type
    let unwrappedSchema = schema;
    if (schema instanceof z.ZodOptional) {
      unwrappedSchema = schema.unwrap() as z.ZodTypeAny;
    }
    
    if (unwrappedSchema instanceof z.ZodBoolean) {
      return 'boolean';
    }
    if (unwrappedSchema instanceof z.ZodDate) {
      return 'date';
    }
    if (unwrappedSchema instanceof z.ZodNumber) {
      return 'number';
    }
    // Check for unsupported types
    if (!(unwrappedSchema instanceof z.ZodString)) {
      console.warn(`Unsupported schema type: ${unwrappedSchema.constructor.name}. Falling back to text input.`);
    }
    return 'text';
  };

  const inputType = getInputType();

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
    validationState === 'neutral' && 'value-input--neutral',
  ]
    .filter(Boolean)
    .join(' ');

  // Render different UI based on input type
  if (inputType === 'boolean') {
    // Boolean toggle button implementation
    const boolValue = Boolean(value);
    
    const handleToggle = () => {
      const newValue = !boolValue;
      // Boolean型は常に検証成功
      const result = schema.safeParse(newValue);
      if (result.success) {
        setValidationState('valid');
        onValueChange(result.data);
      }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      // Space or Enter key toggles the value
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault(); // Prevent default button behavior
        handleToggle();
      }
    };

    return (
      <div data-interactive-input="true" className="value-input-wrapper">
        <button
          role="switch"
          aria-checked={boolValue}
          className={`boolean-toggle boolean-toggle--${boolValue ? 'true' : 'false'}`}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
        >
          {boolValue ? 'True' : 'False'}
        </button>
      </div>
    );
  }

  if (inputType === 'date') {
    // Date input implementation
    // Convert Date to YYYY-MM-DD format for input element
    const formatDateForInput = (date: unknown): string => {
      if (!date || !(date instanceof Date)) return '';
      const isoString = date.toISOString();
      return isoString.split('T')[0]; // Extract YYYY-MM-DD
    };

    const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.value;
      
      // Parse YYYY-MM-DD string to Date object
      let parsedValue: Date | undefined;
      if (newValue === '') {
        parsedValue = undefined; // Empty value
      } else {
        parsedValue = new Date(newValue);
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

    return (
      <div data-interactive-input="true" className="value-input-wrapper">
        <input
          type="date"
          className={`${className} date-input`}
          value={formatDateForInput(value)}
          onChange={handleDateChange}
          aria-label="Date input"
          aria-invalid={validationState === 'invalid'}
        />
      </div>
    );
  }

  // Text or Number input (existing implementation)
  const htmlInputType = inputType === 'number' ? 'number' : 'text';

  return (
    <div data-interactive-input="true" className="value-input-wrapper">
      <input
        type={htmlInputType}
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
