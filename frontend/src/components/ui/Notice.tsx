import type { HTMLAttributes, ReactNode } from 'react'

export type NoticeVariant = 'info' | 'success' | 'error' | 'warning'

export interface NoticeProps extends HTMLAttributes<HTMLDivElement> {
  variant?: NoticeVariant
  title?: string
  children?: ReactNode
}

const variantClass: Record<NoticeVariant, string> = {
  info: 'notice-info',
  success: 'notice-success',
  error: 'notice-error',
  warning: 'notice-warning',
}

export function Notice({ variant = 'info', title, className = '', children, ...props }: NoticeProps) {
  const role = variant === 'error' ? 'alert' : 'status'

  return (
    <div className={`notice ${variantClass[variant]} ${className}`.trim()} role={role} {...props}>
      {title ? <p className="font-bold text-[var(--ink)]">{title}</p> : null}
      {children ? <div className={title ? 'mt-1 text-sm' : 'text-sm'}>{children}</div> : null}
    </div>
  )
}
