/**
 * VersionCompare - A/B preference collection showing two resume versions
 * side by side, asking which the user prefers.
 */
import { useState } from 'react';

function VersionCompare({ originalTitle, tailoredTitle, onPrefer }) {
  const [selected, setSelected] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSelect = async (preference) => {
    setSelected(preference);
    setSubmitted(true);
    try {
      await onPrefer(preference);
    } catch (err) {
      console.error('Failed to record preference:', err);
    }
  };

  if (submitted) {
    return (
      <div className="version-compare">
        <div className="version-compare-thanks">
          Thanks for your feedback!
        </div>
      </div>
    );
  }

  return (
    <div className="version-compare">
      <div className="version-compare-title">Which version do you prefer?</div>
      <div className="version-compare-options">
        <button
          className={`version-option ${selected === 'original' ? 'selected' : ''}`}
          onClick={() => handleSelect('original')}
        >
          {originalTitle || 'Original'}
        </button>
        <button
          className={`version-option ${selected === 'tailored' ? 'selected' : ''}`}
          onClick={() => handleSelect('tailored')}
        >
          {tailoredTitle || 'Tailored'}
        </button>
      </div>
    </div>
  );
}

export default VersionCompare;
