import { useId } from "react";

type Props<T extends string | number> = {
  legend: string;
  name: string;
  options: readonly T[];
  value: T;
  /** What to show for an option, when it is not the option itself. */
  labels?: Partial<Record<T, string>>;
  onChange: (value: T) => void;
};

export function OptionGroup<T extends string | number>({ legend, name, options, value, labels, onChange }: Props<T>) {
  const id = useId();
  return (
    <div className="field" role="radiogroup" aria-labelledby={id}>
      <span className="label" id={id}>
        {legend}
      </span>
      <div className="opts" data-count={options.length}>
        {options.map((option) => (
          <label key={option}>
            <input type="radio" name={name} value={option} checked={option === value} onChange={() => onChange(option)} />
            <span>{labels?.[option] ?? option}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
