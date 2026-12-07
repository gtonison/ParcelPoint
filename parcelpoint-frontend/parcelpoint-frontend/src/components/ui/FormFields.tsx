import { forwardRef, useId } from 'react';
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

interface ShellProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

function FieldShell({ id, label, error, hint, children }: ShellProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-navy-800">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-navy-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const control = (error?: string) =>
  `block w-full rounded-lg border bg-white px-3 py-2 text-sm text-navy-900 placeholder:text-navy-300 disabled:bg-navy-50 ${
    error ? 'border-red-400' : 'border-navy-200'
  }`;

const describedBy = (id: string, error?: string, hint?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

interface BaseProps {
  label: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, BaseProps & InputHTMLAttributes<HTMLInputElement>>(
  ({ label, error, hint, id, className = '', ...rest }, ref) => {
    const auto = useId();
    const fid = id ?? auto;
    return (
      <FieldShell id={fid} label={label} error={error} hint={hint}>
        <input
          ref={ref}
          id={fid}
          className={`${control(error)} ${className}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fid, error, hint)}
          {...rest}
        />
      </FieldShell>
    );
  },
);
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, BaseProps & TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ label, error, hint, id, className = '', ...rest }, ref) => {
    const auto = useId();
    const fid = id ?? auto;
    return (
      <FieldShell id={fid} label={label} error={error} hint={hint}>
        <textarea
          ref={ref}
          id={fid}
          rows={3}
          className={`${control(error)} ${className}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fid, error, hint)}
          {...rest}
        />
      </FieldShell>
    );
  },
);
Textarea.displayName = 'Textarea';

export const Select = forwardRef<HTMLSelectElement, BaseProps & SelectHTMLAttributes<HTMLSelectElement>>(
  ({ label, error, hint, id, className = '', children, ...rest }, ref) => {
    const auto = useId();
    const fid = id ?? auto;
    return (
      <FieldShell id={fid} label={label} error={error} hint={hint}>
        <select
          ref={ref}
          id={fid}
          className={`${control(error)} ${className}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fid, error, hint)}
          {...rest}
        >
          {children}
        </select>
      </FieldShell>
    );
  },
);
Select.displayName = 'Select';
