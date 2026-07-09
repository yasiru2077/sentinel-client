import { type ButtonHTMLAttributes } from 'react';
import { clsx } from 'clsx';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center gap-2 font-medium',
        'rounded-[var(--radius-sm)] transition-all duration-200 cursor-pointer',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100',

        // Sizes
        size === 'sm' && 'px-3 py-1.5 text-xs',
        size === 'md' && 'px-4 py-2 text-sm',
        size === 'lg' && 'px-6 py-3 text-base',

        // Variants
        variant === 'primary' && [
          'bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] text-black font-semibold',
          'hover:shadow-[0_0_20px_var(--accent-glow)] hover:brightness-110',
          'active:scale-[0.97]',
          'border border-transparent'
        ],
        variant === 'ghost' && [
          'bg-transparent text-[var(--text-secondary)] border border-transparent',
          'hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]',
        ],
        variant === 'danger' && [
          'bg-[var(--bg-elevated)] text-[var(--red)] border border-[var(--red-dim)]',
          'hover:bg-[var(--red)] hover:text-white hover:shadow-[0_0_15px_var(--red-dim)] hover:border-[var(--red)]',
          'active:scale-[0.97]',
        ],
        variant === 'outline' && [
          'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border)]',
          'hover:border-[var(--accent)] hover:text-[var(--accent)]',
          'hover:bg-[var(--accent-dim)] hover:shadow-[0_0_15px_var(--accent-dim)]',
          'active:scale-[0.97]'
        ],

        className
      )}
      {...props}
    >
      {loading ? <span className="spinner" /> : children}
    </button>
  );
}
