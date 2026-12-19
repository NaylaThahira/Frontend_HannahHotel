'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Check, Search, ChevronDown } from 'lucide-react';
import { HOTEL_ICON_MAP, HOTEL_ICON_NAMES, getHotelIcon } from '@/lib/hotel-icons';

interface IconPickerProps {
  value: string;
  onChange: (iconName: string) => void;
  className?: string;
}

export default function IconPicker({ value, onChange, className = '' }: IconPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const filteredIcons = useMemo(() => {
    if (!search.trim()) {
      return HOTEL_ICON_NAMES.slice(0, 100);
    }
    const lowerSearch = search.toLowerCase();
    return HOTEL_ICON_NAMES
      .filter((name) => name.toLowerCase().includes(lowerSearch))
      .slice(0, 100);
  }, [search]);

  const SelectedIcon = getHotelIcon(value);

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 text-sm transition-all duration-200 focus-visible:outline-none ${
          isOpen
            ? 'border-primary ring-2 ring-primary/15 shadow-sm'
            : 'border-primary/20 shadow-xs hover:border-primary/45'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-6 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
            <SelectedIcon size={14} />
          </span>
          <span className="truncate font-medium text-ink">{value || 'Pilih Ikon'}</span>
        </div>
        <ChevronDown
          size={15}
          aria-hidden="true"
          className={`shrink-0 text-primary/70 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute z-50 mt-2 w-[264px] rounded-xl border border-primary/15 bg-white p-2 shadow-[0_18px_40px_rgba(0,40,20,0.16)] ring-1 ring-primary/5 focus:outline-none"
        >
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-primary/55" size={14} />
            <input
              type="text"
              placeholder="Cari ikon..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-primary/20 bg-cream/70 py-1.5 pl-8 pr-3 text-sm text-ink placeholder:text-secondary/60 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          <div className="max-h-60 space-y-0.5 overflow-y-auto pr-0.5">
            {filteredIcons.length === 0 ? (
              <div className="py-3 text-center text-xs text-secondary">Ikon tidak ditemukan</div>
            ) : (
              filteredIcons.map((iconName) => {
                const IconComponent = HOTEL_ICON_MAP[iconName];
                if (!IconComponent) return null;
                const isSelected = value === iconName;

                return (
                  <button
                    key={iconName}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(iconName);
                      setIsOpen(false);
                      setSearch('');
                    }}
                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                      isSelected
                        ? 'bg-primary/[0.08] font-semibold text-primary'
                        : 'text-ink/85 hover:bg-cream hover:text-primary'
                    }`}
                  >
                    <span
                      className={`grid size-7 shrink-0 place-items-center rounded-md transition-colors ${
                        isSelected
                          ? 'bg-primary text-white'
                          : 'bg-cream text-primary/70'
                      }`}
                    >
                      <IconComponent size={15} />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{iconName}</span>
                    {isSelected && <Check size={15} className="shrink-0 text-orange" aria-hidden="true" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
