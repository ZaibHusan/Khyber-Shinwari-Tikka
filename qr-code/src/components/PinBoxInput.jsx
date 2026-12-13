import { useRef } from 'react';

export default function PinBoxInput({
  value = '',
  onChange,
  disabled = false,
  autoFocus = false,
}) {
  const inputsRef = useRef([]);
  const digits = String(value || '')
    .replace(/\D/g, '')
    .slice(0, 4)
    .split('');

  const updateAt = (index, char) => {
    const next = [digits[0] || '', digits[1] || '', digits[2] || '', digits[3] || ''];
    next[index] = char;
    onChange(next.join(''));
  };

  const handleChange = (index, e) => {
    const clean = e.target.value.replace(/\D/g, '');
    if (!clean) {
      updateAt(index, '');
      return;
    }
    if (clean.length > 1) {
      const pasted = clean.slice(0, 4);
      onChange(pasted);
      const focusIdx = Math.min(3, pasted.length - 1);
      inputsRef.current[focusIdx]?.focus();
      return;
    }
    updateAt(index, clean);
    if (index < 3) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      updateAt(index - 1, '');
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 3) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  return (
    <div className="qr-pin-boxes">
      {[0, 1, 2, 3].map((idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el;
          }}
          type="tel"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={4}
          disabled={disabled}
          autoFocus={autoFocus && idx === 0}
          value={digits[idx] || ''}
          onChange={(e) => handleChange(idx, e)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          aria-label={`Table code digit ${idx + 1}`}
        />
      ))}
    </div>
  );
}
