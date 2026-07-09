import { clsx } from 'clsx';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export function Textarea({ label, error, className, id, ...props }: TextareaProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-xs font-medium text-[var(--text-secondary)] tracking-wide">
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={3}
        className={clsx(
          'w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]',
          'text-[var(--text-primary)] text-sm shadow-inner resize-none',
          'px-3 py-2.5 rounded-[var(--radius-md)]',
          'placeholder:text-[var(--text-muted)]',
          'focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-dim)]',
          'hover:border-[var(--border)] transition-all duration-200',
          error && 'border-[var(--red)] focus:border-[var(--red)] focus:ring-[var(--red-dim)]',
          className
        )}
        {...props}
      />
      {error && (
        <p className="text-xs text-[var(--red)] flex items-center gap-1 mt-0.5">
          <span className="font-bold text-[10px]">✕</span> {error}
        </p>
      )}
    </div>
  );
}
