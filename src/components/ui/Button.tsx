import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type Size = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const baseClasses =
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0b0f] focus-visible:ring-[#6366f1] disabled:opacity-50 disabled:cursor-not-allowed active:translate-y-[1px] whitespace-nowrap';

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-[#6366f1] text-white hover:bg-[#5457e0] shadow-[0_0_0_1px_rgba(99,102,241,0.5),0_8px_24px_-8px_rgba(99,102,241,0.6)]',
  secondary:
    'bg-[#1a1d24] text-white border border-[rgba(255,255,255,0.08)] hover:bg-[#232730] hover:border-[rgba(255,255,255,0.16)]',
  ghost:
    'text-[#9ca3af] hover:text-white hover:bg-[rgba(255,255,255,0.04)]',
  danger:
    'bg-[#f43f5e] text-white hover:bg-[#e11d48]',
  outline:
    'border border-[rgba(255,255,255,0.12)] text-white hover:bg-[rgba(255,255,255,0.04)] hover:border-[rgba(255,255,255,0.2)]',
};

const sizeClasses: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-sm',
  icon: 'h-9 w-9 p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading,
      leftIcon,
      rightIcon,
      className,
      children,
      disabled,
      type,
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type ?? 'button'}
        disabled={disabled || loading}
        className={cn(baseClasses, variantClasses[variant], sizeClasses[size], className)}
        {...props}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : leftIcon}
        {children}
        {!loading && rightIcon}
      </button>
    );
  },
);
Button.displayName = 'Button';
