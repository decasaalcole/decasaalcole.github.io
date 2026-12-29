import { BtnProps, BtnValue } from '../../types/types';
import './Btn.css';

export function Btn<T extends BtnValue>({ text, value, selected, setSelected }: BtnProps<T>) {
  return (
    <button
      type="button"
      className="filter-btn"
      aria-pressed={selected}
      onClick={() => setSelected(value)}
    >
      {text}
    </button>
  );
}
