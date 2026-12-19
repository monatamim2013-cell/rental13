import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { CURRENCIES, Currency } from '../types/rental';

export interface ComboOption {
  value: string;
  label?: string;
  meta?: string;
}

interface ComboSelectInputProps {
  value: string;
  onChange: (value: string) => void;
  options: (string | ComboOption)[];
  onSelectOption?: (option: ComboOption) => void;
  placeholder?: string;
  type?: 'text' | 'number';
  dir?: 'rtl' | 'ltr';
  required?: boolean;
  min?: number;
  step?: string | number;
  className?: string;
  inputClassName?: string;
  title?: string;
  dropUp?: boolean;
}

/**
 * Dual Dropdown + Textbox control:
 * Users can type freely in the textbox OR click the dropdown arrow to choose from preset values at any time.
 */
export function ComboSelectInput({
  value,
  onChange,
  options,
  onSelectOption,
  placeholder,
  type = 'text',
  dir,
  required,
  min,
  step,
  className = '',
  inputClassName = '',
  title,
  dropUp,
}: ComboSelectInputProps) {
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(Boolean(dropUp));
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(value);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!focused) {
      setDraft(value);
    }
  }, [value, focused]);

  const normalizedOptions: ComboOption[] = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  );

  useEffect(() => {
    if (!open) return;
    const handleOutside = (ev: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  function toggleDropdown() {
    if (!open && rootRef.current) {
      if (typeof dropUp === 'boolean') {
        setOpenUpward(dropUp);
      } else {
        const rect = rootRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        setOpenUpward(spaceBelow < 220 && spaceAbove > spaceBelow);
      }
    }
    setOpen((prev) => !prev);
  }

  function pickOption(opt: ComboOption) {
    setDraft(opt.value);
    onChange(opt.value);
    onSelectOption?.(opt);
    setOpen(false);
  }

  const displayedValue = type === 'number' && focused ? draft : value;

  return (
    <div ref={rootRef} className={`relative min-w-0 ${className || 'w-full'}`}>
      <div className="flex items-stretch w-full min-w-0 h-[40px] box-border rounded-[11px] border border-[var(--theme-border-accent)] bg-[var(--app-surface)] focus-within:border-[var(--theme-accent-primary)] focus-within:ring-2 focus-within:ring-[var(--theme-focus-ring)] overflow-hidden transition-all">
        <input
          type={type}
          dir={dir}
          required={required}
          min={min}
          step={step}
          title={title}
          value={displayedValue}
          placeholder={placeholder}
          onFocus={(e) => {
            setFocused(true);
            setDraft(value);
            if (type === 'number') {
              e.currentTarget.select();
            }
          }}
          onBlur={() => {
            setFocused(false);
            if (type === 'number' && draft.trim() === '') {
              onChange('0');
              setDraft('0');
            }
          }}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            if (type === 'number') {
              if (next.trim() !== '') {
                onChange(next);
              }
            } else {
              onChange(next);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' && normalizedOptions.length > 0) {
              if (!open) toggleDropdown();
            }
          }}
          className={`flex-1 min-w-0 h-full bg-transparent px-3 py-0 text-xs sm:text-sm font-semibold text-[var(--theme-text-main)] focus:outline-none ${inputClassName}`}
        />
        {normalizedOptions.length > 0 && (
          <button
            type="button"
            tabIndex={-1}
            onClick={toggleDropdown}
            title="اختر من القائمة"
            aria-label="اختر من القائمة"
            className="px-2.5 min-w-[36px] flex items-center justify-center border-s border-[var(--theme-border-soft)] bg-[var(--theme-surface-light)] hover:bg-[var(--app-accent-soft)] text-[var(--theme-text-muted)] hover:text-[var(--theme-accent-primary)] transition-colors shrink-0 cursor-pointer"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${
                open ? 'rotate-180' : ''
              }`}
            />
          </button>
        )}
      </div>

      {open && normalizedOptions.length > 0 && (
        <div
          role="listbox"
          className={`absolute start-0 z-[70] w-full min-w-[140px] max-w-[calc(100vw-2rem)] max-h-56 overflow-y-auto rounded-xl border border-[var(--theme-border-accent)] bg-[var(--app-surface)] shadow-2xl py-1 ${
            openUpward ? 'bottom-full mb-1' : 'top-full mt-1'
          }`}
        >
          {normalizedOptions.map((opt, idx) => {
            const isSelected = String(value) === String(opt.value);
            return (
              <button
                key={`${opt.value}-${idx}`}
                type="button"
                onClick={() => pickOption(opt)}
                className={`w-full text-start px-3 py-1.5 text-xs flex items-center justify-between gap-2 transition-colors ${
                  isSelected
                    ? 'bg-[var(--app-accent-soft)] text-[var(--theme-accent-primary)] font-extrabold'
                    : 'text-[var(--theme-text-main)] hover:bg-[var(--theme-surface-light)] font-medium'
                }`}
              >
                <span className="truncate">{opt.label || opt.value}</span>
                {opt.meta && (
                  <span className="text-[10px] opacity-65 font-mono-num shrink-0">
                    {opt.meta}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface AmountCurrencyComboInputProps {
  amount: string;
  onAmountChange: (value: string) => void;
  currency: Currency;
  onCurrencyChange: (currency: Currency) => void;
  placeholder?: string;
  min?: number;
  step?: string | number;
  required?: boolean;
  className?: string;
  ariaLabel?: string;
  dropUp?: boolean;
}

/**
 * Unified Single Textbox + Currency Combobox control:
 * Direct numeric textbox paired with an integrated currency dropdown selector.
 */
export function AmountCurrencyComboInput({
  amount,
  onAmountChange,
  currency,
  onCurrencyChange,
  placeholder = '0',
  min = 0,
  step = 'any',
  required,
  className = '',
  ariaLabel = 'المبلغ والعملة',
  dropUp,
}: AmountCurrencyComboInputProps) {
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(Boolean(dropUp));
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (ev: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  function computeDirection() {
    if (!rootRef.current) return;
    if (typeof dropUp === 'boolean') {
      setOpenUpward(dropUp);
    } else {
      const rect = rootRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setOpenUpward(spaceBelow < 180 && spaceAbove > spaceBelow);
    }
  }

  function toggleDropdown() {
    if (!open) {
      computeDirection();
    }
    setOpen((prev) => !prev);
  }

  const activeCurrency = CURRENCIES.find((c) => c.value === currency) || CURRENCIES[0];

  return (
    <div ref={rootRef} className={`relative min-w-0 ${className || 'w-full'}`}>
      <div className="flex items-stretch w-full min-w-0 h-[40px] box-border rounded-[11px] border border-[var(--theme-border-accent)] bg-[var(--app-surface)] focus-within:border-[var(--theme-accent-primary)] focus-within:ring-2 focus-within:ring-[var(--theme-focus-ring)] overflow-hidden transition-all">
        <input
          type="number"
          min={min}
          step={step}
          required={required}
          value={amount}
          aria-label={ariaLabel}
          placeholder={placeholder}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => onAmountChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' && e.altKey) {
              e.preventDefault();
              if (!open) toggleDropdown();
            }
          }}
          className="flex-1 min-w-0 h-full bg-transparent px-3 py-0 text-sm font-mono-num font-semibold text-[var(--theme-text-main)] focus:outline-none"
        />
        <button
          type="button"
          onClick={toggleDropdown}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={`اختيار العملة (${activeCurrency.value})`}
          title={`العملة: ${activeCurrency.label}`}
          className="px-2.5 min-w-[4.5rem] flex items-center justify-center gap-1.5 border-s border-[var(--theme-border-soft)] bg-[var(--theme-surface-light)] hover:bg-[var(--app-accent-soft)] text-[var(--theme-text-main)] hover:text-[var(--theme-accent-primary)] transition-colors shrink-0 cursor-pointer"
        >
          <span className="text-xs font-extrabold font-mono-num">{activeCurrency.value}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 opacity-75 transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>

      {open && (
        <div
          role="listbox"
          className={`absolute end-0 z-[70] min-w-[175px] max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--theme-border-accent)] bg-[var(--app-surface)] shadow-2xl py-1 ${
            openUpward ? 'bottom-full mb-1' : 'top-full mt-1'
          }`}
        >
          {CURRENCIES.map((c) => {
            const isSelected = c.value === currency;
            return (
              <button
                key={c.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onCurrencyChange(c.value);
                  setOpen(false);
                }}
                className={`w-full text-start px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
                  isSelected
                    ? 'bg-[var(--app-accent-soft)] text-[var(--theme-accent-primary)] font-extrabold'
                    : 'text-[var(--theme-text-main)] hover:bg-[var(--theme-surface-light)] font-medium'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono-num font-bold">{c.value}</span>
                  {c.label && c.label !== c.value && (
                    <span className="text-[11px] opacity-80 truncate">{c.label}</span>
                  )}
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
