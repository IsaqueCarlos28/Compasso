import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  loading?: boolean
  leadingIcon?: ReactNode
  ref?: Ref<HTMLButtonElement>
}

const variantClass: Record<ButtonVariant, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
}

export function Button({
  variant = 'primary',
  loading = false,
  leadingIcon,
  className = '',
  disabled,
  type = 'button',
  children,
  ref,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading

  return (
    <button
      ref={ref}
      type={type}
      className={`btn ${variantClass[variant]} ${className}`.trim()}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <span aria-hidden="true">...</span> : leadingIcon}
      <span>{children}</span>
    </button>
  )
}
