import React from 'react'
import { AlertCircle, Compass, RefreshCw } from 'lucide-react'

interface LoadingStateProps {
  message?: string
  compact?: boolean
}

export function LoadingState({ message = 'Loading travel intelligence...', compact = false }: LoadingStateProps) {
  if (compact) {
    return (
      <div className="flex items-center justify-center gap-3 py-8 text-sm text-[#94A3B8]" role="status" aria-live="polite">
        <div className="w-5 h-5 rounded-full border-2 border-[#38BDF8]/30 border-t-[#38BDF8] animate-spin" />
        <span>{message}</span>
      </div>
    )
  }

  return (
    <div
      className="min-h-[50vh] w-full flex flex-col items-center justify-center gap-5 px-4 py-16 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="relative flex items-center justify-center">
        <div className="w-16 h-16 rounded-full border-2 border-[#2563EB]/25 border-t-[#38BDF8] animate-spin" />
        <Compass className="w-6 h-6 text-[#06B6D4] absolute" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-white tracking-wide">{message}</p>
        <p className="text-xs font-mono text-[#94A3B8] uppercase tracking-widest">
          TRAVELMIND AI
        </p>
      </div>
    </div>
  )
}

export function SkeletonCard() {
  return (
    <div className="rounded-2xl glass-panel p-5 space-y-4 overflow-hidden" aria-hidden="true">
      <div className="h-40 w-full rounded-xl skeleton-shimmer" />
      <div className="space-y-2.5">
        <div className="h-4 w-2/3 rounded-lg skeleton-shimmer" />
        <div className="h-3 w-full rounded-lg skeleton-shimmer" />
        <div className="h-3 w-4/5 rounded-lg skeleton-shimmer" />
      </div>
    </div>
  )
}

interface EmptyStateProps {
  icon?: React.ReactNode
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
}

export function EmptyState({ icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="rounded-3xl glass-panel p-10 sm:p-12 text-center max-w-lg mx-auto space-y-4 border border-[#38BDF8]/15">
      <div className="w-14 h-14 rounded-2xl bg-[#2563EB]/15 border border-[#38BDF8]/25 text-[#38BDF8] flex items-center justify-center mx-auto">
        {icon || <Compass className="w-7 h-7" />}
      </div>
      <div className="space-y-1.5">
        <h3 className="text-lg font-bold text-white font-display">{title}</h3>
        <p className="text-sm text-[#94A3B8] leading-relaxed">{description}</p>
      </div>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="btn-primary px-6 py-2.5 text-sm cursor-pointer">
          {actionLabel}
        </button>
      )}
    </div>
  )
}

interface ErrorStateProps {
  title?: string
  message: string
  onRetry?: () => void
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      className="rounded-3xl glass-panel p-8 sm:p-10 text-center max-w-lg mx-auto space-y-4 border border-red-500/25"
      role="alert"
    >
      <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/25 text-red-400 flex items-center justify-center mx-auto">
        <AlertCircle className="w-7 h-7" />
      </div>
      <div className="space-y-1.5">
        <h3 className="text-lg font-bold text-white font-display">{title}</h3>
        <p className="text-sm text-[#94A3B8] leading-relaxed">{message}</p>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary px-5 py-2.5 text-sm cursor-pointer">
          <RefreshCw className="w-4 h-4 text-[#38BDF8]" />
          <span>Try Again</span>
        </button>
      )}
    </div>
  )
}
