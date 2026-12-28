import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils/cn'

export function Button({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={cn('min-h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-surface hover:opacity-90', className)} {...props} />
}
