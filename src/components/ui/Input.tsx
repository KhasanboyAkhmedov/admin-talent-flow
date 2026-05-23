import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightIcon, className, id, ...props }, ref) => {
    const inputId = id || `input-${Math.random().toString(36).slice(2, 9)}`;
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-xs font-medium text-[#9ca3af]">
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7280] pointer-events-none">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'w-full h-10 bg-[#111318] border rounded-lg px-3 text-sm text-white placeholder-[#6b7280] transition-colors',
              'focus:outline-none focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/30',
              error
                ? 'border-[#f43f5e] focus:border-[#f43f5e] focus:ring-[#f43f5e]/30'
                : 'border-[rgba(255,255,255,0.08)] hover:border-[rgba(255,255,255,0.16)]',
              leftIcon && 'pl-9',
              rightIcon && 'pr-9',
              className,
            )}
            {...props}
          />
          {rightIcon && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b7280]">
              {rightIcon}
            </span>
          )}
        </div>
        {error ? (
          <p className="text-xs text-[#f43f5e]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-[#6b7280]">{hint}</p>
        ) : null}
      </div>
    );
  },
);
Input.displayName = 'Input';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className, id, ...props }, ref) => {
    const inputId = id || `textarea-${Math.random().toString(36).slice(2, 9)}`;
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-xs font-medium text-[#9ca3af]">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          className={cn(
            'w-full min-h-24 bg-[#111318] border rounded-lg px-3 py-2 text-sm text-white placeholder-[#6b7280] transition-colors resize-y',
            'focus:outline-none focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/30',
            error
              ? 'border-[#f43f5e] focus:border-[#f43f5e] focus:ring-[#f43f5e]/30'
              : 'border-[rgba(255,255,255,0.08)] hover:border-[rgba(255,255,255,0.16)]',
            className,
          )}
          {...props}
        />
        {error ? (
          <p className="text-xs text-[#f43f5e]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-[#6b7280]">{hint}</p>
        ) : null}
      </div>
    );
  },
);
Textarea.displayName = 'Textarea';
