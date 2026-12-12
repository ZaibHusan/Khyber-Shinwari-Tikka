import { useRef } from 'react';
import './PinBoxInput.css';

export default function PinBoxInput({
  value = '',
  onChange,
  disabled = false,
  autoFocus = false,
  ariaLabel = '4-digit PIN',
}) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length: 4 }, (_, i) => value[i] || '');

  const updateAt = (index, char) => {
    const next = [...digits];
    next[index] = char;
    onChange(next.join(''));
  };

  const handleChange = (index, e) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) {
      updateAt(index, '');
      return;
    }
    if (raw.length > 1) {
      const merged = raw.slice(0, 4);
      onChange(merged);
      const targetIdx = Math.min(3, merged.length - 1);
      inputsRef.current[targetIdx]?.focus();
      return;
    }
    updateAt(index, raw);
    if (index < 3) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (digits[index]) {
        updateAt(index, '');
      } else if (index > 0) {
        updateAt(index - 1, '');
        inputsRef.current[index - 1]?.focus();
      }
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData?.getData('text') || '')
      .replace(/\D/g, '')
      .slice(0, 4);
    if (!pasted) return;
    onChange(pasted);
    const targetIdx = Math.min(3, pasted.length - 1);
    inputsRef.current[targetIdx]?.focus();
  };

  return (
    <div className="kst_pin_boxes" role="group" aria-label={ariaLabel}>
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el;
          }}
          type="password"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          disabled={disabled}
          autoFocus={autoFocus && idx === 0}
          aria-label={`${ariaLabel} digit ${idx + 1}`}
          onChange={(e) => handleChange(idx, e)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          className="kst_pin_box"
        />
      ))}
    </div>
  );
}
