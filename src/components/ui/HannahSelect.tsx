'use client'

import { useEffect, useId, useRef, useState, type ComponentType } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export type HannahSelectOption = {
  value: string
  label: string
  description?: string
  icon?: ComponentType<{ size?: number; className?: string }>
  accent?: boolean
}

interface HannahSelectProps {
  id?: string
  name?: string
  ariaLabel?: string
  value: string
  options: HannahSelectOption[]
  onChange: (value: string) => void
  placeholder?: string
  variant?: 'admin' | 'header'
  headerLabel?: string
  leadingIcon?: ComponentType<{ size?: number; className?: string }>
  align?: 'left' | 'right'
  menuWidthClass?: string
  className?: string
  disabled?: boolean
}

export default function HannahSelect({
  id,
  name,
  ariaLabel,
  value,
  options,
  onChange,
  placeholder = 'Pilih opsi',
  variant = 'admin',
  headerLabel,
  leadingIcon: LeadingIcon,
  align = 'left',
  menuWidthClass,
  className = '',
  disabled = false,
}: HannahSelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const generatedId = useId()
  const buttonId = id || `hannah-select-${generatedId}`
  const listboxId = `${buttonId}-listbox`

  const selectedOption = options.find((opt) => opt.value === value)

  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleSelect = (nextValue: string) => {
    onChange(nextValue)
    setIsOpen(false)
    triggerRef.current?.focus()
  }

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
        return
      }
      const currentIdx = options.findIndex((opt) => opt.value === value)
      const delta = event.key === 'ArrowDown' ? 1 : -1
      const nextIdx =
        currentIdx === -1
          ? 0
          : (currentIdx + delta + options.length) % options.length
      if (options[nextIdx]) {
        onChange(options[nextIdx].value)
      }
    }
  }

  const isHeader = variant === 'header'

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {name && <input type="hidden" name={name} value={value} />}

      <button
        ref={triggerRef}
        id={buttonId}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={
          isHeader
            ? `inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold tracking-wider transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peach ${
                isOpen
                  ? 'border-peach/60 bg-white/15 text-peach shadow-[0_0_0_3px_rgba(255,220,198,0.12)]'
                  : 'border-white/20 bg-white/10 text-peach hover:border-peach/50 hover:bg-white/15'
              }`
            : `flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border bg-white px-3.5 py-2.5 text-left text-sm transition-all duration-200 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                isOpen
                  ? 'border-primary ring-2 ring-primary/15 shadow-sm'
                  : 'border-primary/20 shadow-xs hover:border-primary/45'
              }`
        }
      >
        <span className="flex min-w-0 items-center gap-2">
          {LeadingIcon && (
            <LeadingIcon
              size={isHeader ? 14 : 16}
              className={isHeader ? 'shrink-0 text-peach' : 'shrink-0 text-primary'}
            />
          )}
          <span
            className={
              isHeader
                ? 'truncate'
                : `truncate font-medium ${selectedOption ? 'text-ink' : 'text-secondary/60'}`
            }
          >
            {selectedOption?.label ?? placeholder}
          </span>
        </span>
        <ChevronDown
          size={isHeader ? 14 : 16}
          aria-hidden="true"
          className={`shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          } ${isHeader ? 'text-peach/90' : 'text-primary/70'}`}
        />
      </button>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-labelledby={buttonId}
          className={`absolute z-50 mt-2 overflow-hidden rounded-xl border border-primary/15 bg-white p-1.5 shadow-[0_18px_40px_rgba(0,40,20,0.16)] ring-1 ring-primary/5 ${
            align === 'right' ? 'right-0' : 'left-0'
          } ${menuWidthClass || (isHeader ? 'w-72' : 'w-full min-w-[200px]')}`}
        >
          {headerLabel && (
            <div className="border-b border-primary/10 px-3 pb-2 pt-1.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange">
                {headerLabel}
              </p>
            </div>
          )}

          <div className={`max-h-64 space-y-0.5 overflow-y-auto ${headerLabel ? 'pt-1.5' : ''}`}>
            {options.map((opt) => {
              const isSelected = opt.value === value
              const OptionIcon = opt.icon

              return (
                <button
                  key={opt.value || '__empty__'}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(opt.value)}
                  className={`group flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-all duration-150 ${
                    isSelected
                      ? 'bg-primary/[0.08] text-primary'
                      : opt.accent
                        ? 'text-orange hover:bg-cream hover:text-primary'
                        : 'text-ink/85 hover:bg-cream hover:text-primary'
                  }`}
                >
                  {OptionIcon && (
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-lg border transition-colors ${
                        isSelected
                          ? 'border-primary bg-primary text-white shadow-xs'
                          : 'border-primary/10 bg-cream text-primary/70 group-hover:border-primary/25 group-hover:bg-white group-hover:text-primary'
                      }`}
                    >
                      <OptionIcon size={15} />
                    </span>
                  )}

                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate text-sm ${
                        isSelected
                          ? 'font-semibold text-primary'
                          : opt.accent
                            ? 'font-semibold'
                            : 'font-medium'
                      }`}
                    >
                      {opt.label}
                    </span>
                    {opt.description && (
                      <span className="mt-0.5 block truncate text-xs text-secondary/75">
                        {opt.description}
                      </span>
                    )}
                  </span>

                  {isSelected && (
                    <Check
                      size={16}
                      aria-hidden="true"
                      className="ml-auto shrink-0 text-orange"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
