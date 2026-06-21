import React, { useState, useRef, useEffect } from 'react';

/**
 * SearchableSelect — A premium searchable dropdown combobox.
 *
 * Props:
 *   options       – array of { value, label, sub, badge }
 *   value         – selected value string
 *   onChange      – (value) => void
 *   placeholder   – placeholder text for the search input
 *   emptyText     – text shown when no results match
 *   required      – HTML5 required
 *   renderOption  – optional custom renderer (option) => JSX
 */
export default function SearchableSelect({
  options = [],
  value,
  onChange,
  placeholder = 'Search or select…',
  emptyText = 'No results found',
  required = false,
  renderOption,
}) {
  const [query, setQuery]     = useState('');
  const [open, setOpen]       = useState(false);
  const [activeIdx, setActive] = useState(-1);

  const wrapRef  = useRef(null);
  const inputRef = useRef(null);

  // Derive label from selected value
  const selected = options.find(o => o.value === value);

  // Filter options by query
  const filtered = query.trim()
    ? options.filter(o =>
        o.label?.toLowerCase().includes(query.toLowerCase()) ||
        o.sub?.toLowerCase().includes(query.toLowerCase())
      )
    : options;

  // Click outside → close
  useEffect(() => {
    const handler = (e) => {
      if (!wrapRef.current?.contains(e.target)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleKeyDown = (e) => {
    if (!open) { if (e.key === 'Enter' || e.key === ' ') openDrop(); return; }
    if (e.key === 'ArrowDown')  { e.preventDefault(); setActive(i => Math.min(i + 1, filtered.length - 1)); }
    if (e.key === 'ArrowUp')    { e.preventDefault(); setActive(i => Math.max(i - 1, 0)); }
    if (e.key === 'Enter' && activeIdx >= 0) { e.preventDefault(); select(filtered[activeIdx]); }
    if (e.key === 'Escape')     { e.preventDefault(); closeDrop(); }
  };

  const openDrop = () => {
    setOpen(true);
    setQuery('');
    setActive(-1);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const closeDrop = () => {
    setOpen(false);
    setQuery('');
    setActive(-1);
  };

  const select = (opt) => {
    onChange(opt.value);
    closeDrop();
  };

  const clear = (e) => {
    e.stopPropagation();
    onChange('');
    closeDrop();
  };

  return (
    <div className={`ss-wrap ${open ? 'ss-open' : ''}`} ref={wrapRef} onKeyDown={handleKeyDown}>
      {/* Hidden native input for form validation */}
      <input type="text" required={required} value={value || ''} onChange={() => {}}
        style={{ position: 'absolute', opacity: 0, width: 0, height: 0, pointerEvents: 'none' }}
        tabIndex={-1} />

      {/* Trigger */}
      <button
        type="button"
        className="ss-trigger"
        onClick={() => open ? closeDrop() : openDrop()}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {selected ? (
          <div className="ss-trigger-selected">
            <div className="ss-trigger-label">{selected.label}</div>
            {selected.sub && <div className="ss-trigger-sub">{selected.sub}</div>}
          </div>
        ) : (
          <span className="ss-trigger-placeholder">{placeholder}</span>
        )}
        <div className="ss-trigger-icons">
          {selected && (
            <span className="ss-clear-btn" onClick={clear} title="Clear">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
            </span>
          )}
          <span className="material-symbols-outlined ss-chevron">
            {open ? 'expand_less' : 'expand_more'}
          </span>
        </div>
      </button>

      {/* Dropdown */}
      {open && (
        <div className="ss-dropdown" role="listbox">
          {/* Search input */}
          <div className="ss-search-wrap">
            <span className="material-symbols-outlined ss-search-icon">search</span>
            <input
              ref={inputRef}
              className="ss-search-input"
              type="text"
              placeholder="Type to search…"
              value={query}
              onChange={e => { setQuery(e.target.value); setActive(-1); }}
              autoComplete="off"
            />
            {query && (
              <button className="ss-search-clear" type="button" onClick={() => setQuery('')}>
                <span className="material-symbols-outlined" style={{ fontSize: 14 }}>close</span>
              </button>
            )}
          </div>

          {/* Count */}
          {query && (
            <div className="ss-count">
              {filtered.length} result{filtered.length !== 1 ? 's' : ''} for "{query}"
            </div>
          )}

          {/* Options list */}
          <ul className="ss-list">
            {filtered.length === 0 ? (
              <li className="ss-empty">
                <span className="material-symbols-outlined" style={{ fontSize: 28, color: 'var(--border)' }}>search_off</span>
                {emptyText}
              </li>
            ) : (
              filtered.map((opt, i) => (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={opt.value === value}
                  className={`ss-option ${opt.value === value ? 'ss-selected' : ''} ${i === activeIdx ? 'ss-active' : ''}`}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => { e.preventDefault(); select(opt); }}
                >
                  {renderOption ? renderOption(opt) : (
                    <div className="ss-option-inner">
                      <div className="ss-option-label">{opt.label}</div>
                      {opt.sub && <div className="ss-option-sub">{opt.sub}</div>}
                    </div>
                  )}
                  {opt.value === value && (
                    <span className="material-symbols-outlined ss-check">check</span>
                  )}
                  {opt.badge && (
                    <span className={`ss-badge ${opt.badge.type}`}>{opt.badge.text}</span>
                  )}
                </li>
              ))
            )}
          </ul>

          {/* Footer hint */}
          <div className="ss-footer">
            <kbd>↑↓</kbd> navigate &nbsp;·&nbsp; <kbd>Enter</kbd> select &nbsp;·&nbsp; <kbd>Esc</kbd> close
          </div>
        </div>
      )}
    </div>
  );
}
