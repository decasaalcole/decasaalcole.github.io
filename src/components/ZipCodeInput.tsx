import { useRef, useState } from 'react';
import { useLanguage } from '../i18n/language';
import './ZipCodeInput.css';

const LENGTH = 5;

interface ZipCodeInputProps {
  zipCode: number;
  setZipCode: (zipCode: number) => void;
}

export function ZipCodeInput({ zipCode, setZipCode }: ZipCodeInputProps) {
  const { t } = useLanguage();
  // The app keeps the zip code as a number, which loses the leading zero of Alicante ("03001")
  const [text, setText] = useState(zipCode ? String(zipCode).padStart(LENGTH, '0') : '');
  const inputRef = useRef<HTMLInputElement>(null);
  const isFirstClick = useRef(false);

  const update = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, LENGTH);
    setText(digits);
    setZipCode(digits.length === LENGTH ? Number(digits) : 0);
  };

  // Like a browser's address bar: the first click selects the whole zip code, so typing
  // replaces it, and the next one places the cursor to correct a single digit.
  const handlePointerDown = (e: React.PointerEvent<HTMLInputElement>) => {
    isFirstClick.current = document.activeElement !== e.currentTarget;
  };

  const handleClick = (e: React.MouseEvent<HTMLInputElement>) => {
    const { selectionStart, selectionEnd } = e.currentTarget;
    if (isFirstClick.current && selectionStart === selectionEnd) e.currentTarget.select();
    isFirstClick.current = false;
  };

  const handleClear = () => {
    update('');
    inputRef.current?.focus();
  };

  return (
    <div className="zip">
      <label htmlFor="zip-code">{t.hero.zipCode}</label>
      <div className="zip__field">
        <input
          ref={inputRef}
          id="zip-code"
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={LENGTH}
          value={text}
          onChange={(e) => update(e.target.value)}
          onPointerDown={handlePointerDown}
          onClick={handleClick}
        />
        {text && (
          <button type="button" aria-label={t.hero.clearZipCode} onClick={handleClear}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
