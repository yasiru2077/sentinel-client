import { forwardRef, type InputHTMLAttributes } from 'react';
import { clsx } from 'clsx';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  prefix?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, prefix, className, id, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={id}
            className="text-xs font-medium text-[var(--text-secondary)] tracking-wide"
          >
            {label}
          </label>
        )}
        <div className="relative group">
          {prefix && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
               <span className="text-[var(--primary)] font-bold text-sm font-mono">{prefix}</span>
            </div>
          )}
          <input
            ref={ref}
            id={id}
            className={clsx(
              'w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]',
              'text-[var(--text-primary)] text-sm shadow-inner',
              'py-2.5 rounded-[var(--radius-md)]',
              prefix ? 'pl-8 pr-3' : 'px-3',
              'placeholder:text-[var(--text-muted)]',
              'focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-dim)]',
              'hover:border-[var(--border)] transition-all duration-200',
              error && 'border-[var(--red)] focus:border-[var(--red)] focus:ring-[var(--red-dim)]',
              className
            )}
            {...props}
          />
        </div>
        {error && (
          <p className="text-xs text-[var(--red)] flex items-center gap-1 mt-0.5">
            <span className="font-bold text-[10px]">✕</span> {error}
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';
