import { useState } from 'react';
import { resumeAPI } from '../services/api';

const STEPS = [
  {
    key: 'education',
    label: 'Education',
    placeholder: 'Describe your education. Include:\n- School name, degree, field of study\n- Location and dates attended\n- Any notable achievements or GPA\n\nExample:\nSouthwestern University, Georgetown TX\nBachelor of Arts in Computer Science, Minor in Business\nAug 2018 - May 2021\nDean\'s List all semesters',
  },
  {
    key: 'experience',
    label: 'Experience',
    placeholder: 'Describe your work experience. Include:\n- Job title, company, location, dates\n- What you did, tools you used, impact you made\n- Any metrics or achievements\n\nExample:\nResearch Assistant at Texas A&M, College Station TX\nJune 2020 - Present\nBuilt a REST API using FastAPI and PostgreSQL for learning management data. Developed a full-stack app with Flask, React and Docker to analyze GitHub data.',
  },
  {
    key: 'projects',
    label: 'Projects',
    placeholder: 'Describe your personal or academic projects. Include:\n- Project name and technologies used\n- What it does and your role\n- Any metrics (downloads, users, stars)\n\nExample:\nGitlytics - Python, Flask, React, PostgreSQL, Docker\nFull-stack web app that visualizes GitHub collaboration data. Implemented OAuth, used Celery and Redis for async tasks.',
  },
  {
    key: 'skills',
    label: 'Technical Skills',
    placeholder: 'List your skills. Include:\n- Programming languages\n- Frameworks and libraries\n- Developer tools\n- Any certifications\n\nExample:\nLanguages: Java, Python, JavaScript, SQL\nFrameworks: React, Node.js, Flask, FastAPI\nTools: Git, Docker, AWS, VS Code',
  },
];

function ResumeCreator({ onComplete }) {
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    education: '',
    experience: '',
    projects: '',
    skills: '',
  });
  const [title, setTitle] = useState('My Resume');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const [editing, setEditing] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const currentStep = STEPS[step];
  const isPreview = step === STEPS.length;

  const handleNext = () => {
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    } else {
      handleGenerate();
    }
  };

  const handleBack = () => {
    if (isPreview) {
      setStep(STEPS.length - 1);
      setPreview(null);
    } else if (step > 0) {
      setStep(step - 1);
    }
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await resumeAPI.createFromForm(
        formData.education,
        formData.experience,
        formData.projects,
        formData.skills,
        title
      );
      setPreview(result);
      setStep(STEPS.length); // go to preview
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to generate resume. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleEditStart = (section, index, text) => {
    setEditing({ section, index });
    setEditValue(text);
  };

  const handleEditSave = () => {
    if (!editing || !preview) return;
    const updated = { ...preview };
    const data = { ...updated.parsed_data };

    if (editing.section === 'personal_info') {
      data.personal_info = { ...data.personal_info, [editing.index]: editValue };
    } else if (editing.section === 'skills') {
      const skills = { ...data.skills };
      skills[editing.index] = editValue.split(',').map(s => s.trim()).filter(Boolean);
      data.skills = skills;
    } else {
      const items = [...(data[editing.section] || [])];
      if (editing.index !== undefined && items[editing.index]) {
        // editing a specific field
        if (typeof editing.field === 'string') {
          items[editing.index] = { ...items[editing.index], [editing.field]: editValue };
        }
      }
      data[editing.section] = items;
    }

    updated.parsed_data = data;
    setPreview(updated);
    setEditing(null);
    setEditValue('');
  };

  const handleEditCancel = () => {
    setEditing(null);
    setEditValue('');
  };

  const handleSave = async () => {
    if (!preview) return;
    setSaving(true);
    try {
      // The resume was already saved when created, just notify parent
      setSaved(true);
      if (onComplete) {
        onComplete(preview);
      }
    } catch (err) {
      setError('Failed to save resume.');
    } finally {
      setSaving(false);
    }
  };

  const canProceed = () => {
    if (step === 0) return formData.education.trim().length > 0;
    // Other steps are optional
    return true;
  };

  // Loading state
  if (loading) {
    return (
      <div className="resume-creator">
        <div className="creator-loading">
          <div className="spinner"></div>
          <p>Generating your resume...</p>
          <p className="creator-loading-sub">AI is structuring your information into a professional format</p>
        </div>
      </div>
    );
  }

  // Preview state
  if (isPreview && preview) {
    const data = preview.parsed_data;
    return (
      <div className="resume-creator">
        <div className="creator-header">
          <h2>Resume Preview</h2>
          <p>Review your generated resume. Click any section to edit.</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {saved && <div className="alert alert-success">Resume saved to your resumes list.</div>}

        {/* Personal Info */}
        {data.personal_info && (
          <div className="preview-section">
            <div className="preview-section-title">Contact Information</div>
            <div className="preview-personal">
              {data.personal_info.name && <div className="preview-name">{data.personal_info.name}</div>}
              <div className="preview-contact-row">
                {[data.personal_info.email, data.personal_info.phone, data.personal_info.location, data.personal_info.linkedin, data.personal_info.github]
                  .filter(Boolean)
                  .join(' | ')}
              </div>
            </div>
          </div>
        )}

        {/* Education */}
        {data.education && data.education.length > 0 && (
          <div className="preview-section">
            <div className="preview-section-title">Education</div>
            {data.education.map((edu, i) => (
              <div key={i} className="preview-item">
                <div className="preview-item-header">
                  <div>
                    <strong>{edu.institution}</strong>
                    {edu.location && <span className="preview-location"> — {edu.location}</span>}
                  </div>
                  {edu.dates && <div className="preview-dates">{edu.dates}</div>}
                </div>
                {(edu.degree || edu.field) && (
                  <div className="preview-item-sub">
                    <em>{[edu.degree, edu.field].filter(Boolean).join(' in ')}</em>
                  </div>
                )}
                {edu.achievements && edu.achievements.length > 0 && (
                  <ul className="preview-bullets">
                    {edu.achievements.map((a, j) => <li key={j}>{a}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Experience */}
        {data.experience && data.experience.length > 0 && (
          <div className="preview-section">
            <div className="preview-section-title">Experience</div>
            {data.experience.map((exp, i) => (
              <div key={i} className="preview-item">
                <div className="preview-item-header">
                  <div>
                    <strong>{exp.title}</strong>
                    {exp.company && <span> — {exp.company}</span>}
                    {exp.location && <span className="preview-location">, {exp.location}</span>}
                  </div>
                  {exp.dates && <div className="preview-dates">{exp.dates}</div>}
                </div>
                {exp.achievements && exp.achievements.length > 0 && (
                  <ul className="preview-bullets">
                    {exp.achievements.map((a, j) => <li key={j}>{a}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Projects */}
        {data.projects && data.projects.length > 0 && (
          <div className="preview-section">
            <div className="preview-section-title">Projects</div>
            {data.projects.map((proj, i) => (
              <div key={i} className="preview-item">
                <div className="preview-item-header">
                  <div>
                    <strong>{proj.name}</strong>
                    {proj.technologies && proj.technologies.length > 0 && (
                      <span className="preview-tech"> | {proj.technologies.join(', ')}</span>
                    )}
                  </div>
                  {proj.dates && <div className="preview-dates">{proj.dates}</div>}
                </div>
                {proj.achievements && proj.achievements.length > 0 && (
                  <ul className="preview-bullets">
                    {proj.achievements.map((a, j) => <li key={j}>{a}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Skills */}
        {data.skills && (
          <div className="preview-section">
            <div className="preview-section-title">Technical Skills</div>
            <div className="preview-skills">
              {Object.entries(data.skills).map(([category, items]) => {
                if (!items || (Array.isArray(items) && items.length === 0)) return null;
                const displayItems = Array.isArray(items) ? items.join(', ') : items;
                if (!displayItems) return null;
                const label = category.charAt(0).toUpperCase() + category.slice(1).replace('_', ' ');
                return (
                  <div key={category} className="preview-skill-row">
                    <strong>{label}:</strong> {displayItems}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {!saved && (
          <div className="form-group" style={{ marginTop: '16px' }}>
            <label className="form-label">Resume Title</label>
            <input
              type="text"
              className="form-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Software Engineer Resume"
            />
          </div>
        )}

        <div className="creator-actions">
          <button className="btn btn-outline" onClick={handleBack}>
            Back to Edit
          </button>
          {!saved ? (
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save Resume'}
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => onComplete && onComplete(preview)}>
              Done
            </button>
          )}
        </div>
      </div>
    );
  }

  // Form steps
  return (
    <div className="resume-creator">
      <div className="creator-header">
        <h2>Create Resume</h2>
        <div className="creator-progress">
          {STEPS.map((s, i) => (
            <div
              key={s.key}
              className={`progress-dot ${i === step ? 'active' : ''} ${i < step ? 'completed' : ''}`}
              onClick={() => i <= step && setStep(i)}
            />
          ))}
        </div>
        <p className="creator-step-label">
          Step {step + 1} of {STEPS.length}: {currentStep.label}
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="form-group">
        <label className="form-label">{currentStep.label}</label>
        <textarea
          className="form-textarea creator-textarea"
          value={formData[currentStep.key]}
          onChange={(e) => setFormData({ ...formData, [currentStep.key]: e.target.value })}
          placeholder={currentStep.placeholder}
          rows={10}
        />
      </div>

      <div className="creator-actions">
        {step > 0 && (
          <button className="btn btn-outline" onClick={handleBack}>
            Back
          </button>
        )}
        <button
          className="btn btn-primary"
          onClick={handleNext}
          disabled={!canProceed()}
        >
          {step === STEPS.length - 1 ? 'Generate Resume' : 'Next'}
        </button>
      </div>
    </div>
  );
}

export default ResumeCreator;
