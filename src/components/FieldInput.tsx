import { labelFor, optionsFor, targetAlert, targetLabel, type FieldDef, type Fields } from "../schema";

interface Props {
  field: FieldDef;
  value: string;
  values: Fields;
  error?: string;
  hint?: string;
  onChange: (value: string) => void;
}

export function FieldInput({ field, value, values, error, hint, onChange }: Props) {
  const id = `f-${field.key}`;
  const max = field.max?.(values);
  const current = values[field.key];
  const alert = targetAlert(field, current, value.trim());
  let input;
  if (field.type === "choice" && field.buttons) {
    // Yes / No: ambas opciones visibles y ninguna elegida hasta que se toca una
    const options = optionsFor(field, values);
    input = (
      <div className="choice-buttons" role="radiogroup" aria-labelledby={`${id}-label`}>
        {options.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={value === o}
            className={value === o ? "choice-button selected" : "choice-button"}
            onClick={() => onChange(o)}
          >
            {o}
          </button>
        ))}
      </div>
    );
  } else if (field.type === "choice") {
    const options = optionsFor(field, values);
    input = (
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} disabled={options.length === 0}>
        <option value="">{options.length === 0 ? (field.dependsOn?.placeholder ?? "Select…") : "Select…"}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  } else if (field.type === "number") {
    input = (
      <input id={id} type="text" inputMode="decimal" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
    );
  } else if (field.type === "text" && field.multiline) {
    input = <textarea id={id} rows={3} value={value} onChange={(e) => onChange(e.target.value)} />;
  } else if (field.type === "text") {
    input = <input id={id} type="text" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />;
  } else {
    input = <input id={id} type={field.type} value={value} onChange={(e) => onChange(e.target.value)} />;
  }
  return (
    <div className={error ? "field has-error" : alert ? "field has-alert" : "field"}>
      <label id={`${id}-label`} htmlFor={field.buttons ? undefined : id}>
        {labelFor(field, values)}
        {field.optional && <span className="optional"> (optional)</span>}
      </label>
      {field.target && <p className="target">Target (Normal): {targetLabel(field.target)}</p>}
      {input}
      {error && <p className="error">{error}</p>}
      {!error && alert && (
        <p className="target-alert" role="status">
          {alert}
        </p>
      )}
      {!error && hint && <p className="hint field-hint">{hint}</p>}
      {!error && max !== undefined && (
        <p className="hint field-hint">
          Capacity {max} t
          {typeof current === "number" && Number.isFinite(current) && current >= 0 && ` · ${Math.round((current / max) * 100)}% full`}
        </p>
      )}
    </div>
  );
}
