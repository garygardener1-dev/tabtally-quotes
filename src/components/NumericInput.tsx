import { useEffect, useState, type FocusEvent } from 'react';

interface NumericInputProps {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  placeholder?: string;
  className?: string;
  /** When true, displays empty string instead of "0" when value is 0 (great for prices, discounts, deposits). */
  emptyWhenZero?: boolean;
  disabled?: boolean;
  'aria-label'?: string;
}

function formatExternalValue(value: number, emptyWhenZero: boolean): string {
  if (!Number.isFinite(value) || value === 0) {
    return emptyWhenZero ? '' : '0';
  }
  return String(value);
}

/**
 * Mobile & desktop-friendly decimal number input.
 * - Uses inputMode="decimal" for native numeric keypad without browser <input type="number"> quirks
 * - Never traps a leading zero (typing "100" into "0" produces "100", never "0100")
 * - Allows backspacing to empty and typing intermediate decimals like "0." or "12.50"
 * - Prevents accidental mouse-wheel changes when scrolling
 */
export function NumericInput({
  id,
  value,
  onChange,
  min = 0,
  max,
  placeholder = '0',
  className = 'input-field font-mono',
  emptyWhenZero = false,
  disabled = false,
  'aria-label': ariaLabel,
}: NumericInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [text, setText] = useState<string>(() =>
    formatExternalValue(value, emptyWhenZero)
  );

  // Sync from external updates (e.g. clicking a quick-service preset or region button) when not actively typing
  useEffect(() => {
    if (!isFocused) {
      setText(formatExternalValue(value, emptyWhenZero));
    }
  }, [value, emptyWhenZero, isFocused]);

  const clampValue = (num: number): number => {
    let next = Number.isFinite(num) ? num : 0;
    if (typeof min === 'number') next = Math.max(min, next);
    if (typeof max === 'number') next = Math.min(max, next);
    return next;
  };

  const handleChange = (rawInput: string) => {
    // Support comma as decimal separator on international mobile keyboards
    let cleaned = rawInput.replace(/,/g, '.').replace(/[^\d.]/g, '');

    // Keep at most one decimal point
    const firstDot = cleaned.indexOf('.');
    if (firstDot !== -1) {
      cleaned =
        cleaned.slice(0, firstDot + 1) +
        cleaned.slice(firstDot + 1).replace(/\./g, '');
    }

    // Strip redundant leading zeros before another digit (e.g. "0100" -> "100", while keeping "0" and "0.5")
    if (/^0+\d/.test(cleaned)) {
      cleaned = cleaned.replace(/^0+(?=\d)/, '');
    }

    setText(cleaned);

    if (cleaned === '' || cleaned === '.') {
      onChange(clampValue(0));
      return;
    }

    const parsed = parseFloat(cleaned);
    if (Number.isFinite(parsed)) {
      onChange(clampValue(parsed));
    }
  };

  const handleFocus = (e: FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    if (text === '0') {
      // Select the lone zero so the first typed digit cleanly replaces it
      e.currentTarget.select();
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    const parsed = text === '' || text === '.' ? 0 : parseFloat(text);
    const clamped = clampValue(Number.isFinite(parsed) ? parsed : 0);
    if (clamped !== value) {
      onChange(clamped);
    }
    setText(formatExternalValue(clamped, emptyWhenZero));
  };

  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={text}
      onChange={(e) => handleChange(e.target.value)}
      onFocus={handleFocus}
      onBlur={handleBlur}
      placeholder={placeholder}
      disabled={disabled}
      aria-label={ariaLabel}
      className={className}
    />
  );
}
