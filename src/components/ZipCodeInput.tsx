import { useState } from 'react';
import './ZipCodeInput.css';

const LENGTH = 5;

interface ZipCodeInputProps {
  zipCode: number;
  setZipCode: (zipCode: number) => void;
}

// A single transparent input covers five tiles that show its digits, so typing, pasting,
// autofill and screen readers work as in any text field.
export function ZipCodeInput({ zipCode, setZipCode }: ZipCodeInputProps) {
  // The app keeps the zip code as a number, which loses the leading zero of Alicante ("03001")
  const [text, setText] = useState(zipCode ? String(zipCode).padStart(LENGTH, '0') : '');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, LENGTH);
    setText(digits);
    setZipCode(digits.length === LENGTH ? Number(digits) : 0);
  };

  const activeTile = Math.min(text.length, LENGTH - 1);

  return (
    <div className="zip">
      <label htmlFor="zip-code">Tu código postal</label>
      <div className="zip__field">
        <input
          id="zip-code"
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          value={text}
          onChange={handleChange}
          onFocus={(e) => e.target.select()}
        />
        <div className="zip__tiles" aria-hidden="true">
          {Array.from({ length: LENGTH }, (_, i) => (
            <span
              key={i}
              className={i === activeTile ? 'zip__tile zip__tile--active' : 'zip__tile'}
            >
              {text[i] ?? ''}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
