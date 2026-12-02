import { useState } from 'react';

const parse = (value) => (value || '').split(',').map(s => s.trim()).filter(Boolean);

function SkillPicker({ value, onChange, options, placeholder }) {
  const [draft, setDraft] = useState('');
  const selected = parse(value);
  const groups = typeof options[0] === 'string' ? [{ items: options }] : options;
  const listed = groups.flatMap(g => g.items);
  const has = (item) => selected.some(s => s.toLowerCase() === item.toLowerCase());
  const customs = selected.filter(s => !listed.some(o => o.toLowerCase() === s.toLowerCase()));
  const emit = (arr) => onChange(arr.join(', '));

  const toggle = (item) => emit(has(item) ? selected.filter(s => s.toLowerCase() !== item.toLowerCase()) : [...selected, item]);

  const addDraft = (text) => {
    let next = selected;
    text.split(',').map(s => s.trim().slice(0, 40)).filter(Boolean).forEach(item => {
      const match = listed.find(o => o.toLowerCase() === item.toLowerCase()) || item;
      if (!next.some(s => s.toLowerCase() === match.toLowerCase())) next = [...next, match];
    });
    emit(next);
    setDraft('');
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addDraft(draft);
    }
  };

  const pill = (item) => (
    <button
      key={item}
      type="button"
      className={`skill-pill${has(item) ? ' selected' : ''}`}
      aria-pressed={has(item)}
      onClick={() => toggle(item)}
    >
      {has(item) && <CheckIcon />}
      {item}
    </button>
  );

  return (
    <div className="skill-picker">
      {groups.map(g => (
        <div key={g.group || 'all'} className="skill-group">
          {g.group && <div className="skill-group-name">{g.group}</div>}
          <div className="skill-pills">{g.items.map(pill)}</div>
        </div>
      ))}
      {customs.length > 0 && (
        <div className="skill-pills">
          {customs.map(item => (
            <span key={item} className="skill-pill selected">
              <CheckIcon />
              {item}
              <button type="button" className="skill-pill-remove" aria-label={`Remove ${item}`} onClick={() => toggle(item)}>×</button>
            </span>
          ))}
        </div>
      )}
      <input
        type="text"
        className="form-input"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => draft.trim() && addDraft(draft)}
        placeholder={placeholder}
      />
    </div>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export default SkillPicker;
