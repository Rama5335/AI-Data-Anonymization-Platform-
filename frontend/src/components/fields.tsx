import { forwardRef, useId, useState } from "react";
import type { InputHTMLAttributes } from "react";
import { t } from "../lib/messages";
import type { MessageKey } from "../lib/messages";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: MessageKey | null;
};

/** Text field with a visible rule, a required mark and an inline error. */
export const TextField = forwardRef<HTMLInputElement, FieldProps>(function TextField(
  { label, value, onChange, hint, error, required, className, ...input },
  ref,
) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <div>
      <div className="text-sm text-ink">
        <label htmlFor={id}>{label}</label>
        {required ? (
          <span aria-hidden className="text-flag">
            {" *"}
          </span>
        ) : null}
      </div>
      <input
        {...input}
        ref={ref}
        id={id}
        className={`input mt-1 ${className ?? ""}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        // Announced as required, but validated by our own code so that the
        // message is in the chosen language and stays on the field.
        aria-required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
      />
      {hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-mute">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-flag">
          {t(error)}
        </p>
      ) : null}
    </div>
  );
});

/** Password field with a show/hide button. */
export const PasswordField = forwardRef<HTMLInputElement, Omit<FieldProps, "type">>(
  function PasswordField(props, ref) {
    const [visible, setVisible] = useState(false);
    const action = t(visible ? "password_hide" : "password_show");
    return (
      <div className="relative">
        <TextField
          {...props}
          ref={ref}
          type={visible ? "text" : "password"}
          spellCheck={false}
          autoCapitalize="none"
          className="pr-12"
        />
        <button
          type="button"
          className="absolute right-1 top-[1.65rem] flex h-9 w-10 items-center justify-center rounded-lg text-mute hover:text-ink"
          onClick={() => setVisible((v) => !v)}
          aria-label={`${action}: ${props.label}`}
          title={action}
        >
          <EyeIcon crossed={visible} />
        </button>
      </div>
    );
  },
);

function EyeIcon({ crossed }: { crossed: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {crossed ? <path d="M4 4l16 16" /> : null}
    </svg>
  );
}
