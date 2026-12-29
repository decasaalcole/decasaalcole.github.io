import { BtnValue } from '../types/types';
import { Option } from '../helpers/labels.helper';
import { Btn } from './btns/Btn';

interface FilterGroupProps<T extends BtnValue> {
  title: string;
  options: Option<T>[];
  selected: T[];
  onToggle: (value: T) => void;
}

export function FilterGroup<T extends BtnValue>({
  title,
  options,
  selected,
  onToggle,
}: FilterGroupProps<T>) {
  return (
    <div className="filter-group" role="group" aria-label={title}>
      <h3>{title}</h3>
      <div className="filter-group__options">
        {options.map(({ value, label }) => (
          <Btn
            key={value}
            text={label}
            value={value}
            selected={selected.includes(value)}
            setSelected={onToggle}
          />
        ))}
      </div>
    </div>
  );
}
