import { useState } from 'react';
import { useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import ScoreDisplay from './ScoreDisplay';
import LinkArrow from './LinkArrow';
import AddBullets from './AddBullets';
import exportResumePdf from '../utils/exportResumePdf';
import { useErrorToast } from '../hooks/useErrorToast';
import { skillLabel, skillsHeading, orderedSkillEntries, normalizeSkills, tidyLibraryNames } from '../utils/skillSections';

function ResumeViewer({ resume, onUpdate, onClose, onExportPdf }) {
  const data = resume.parsedData || {};
  const [editing, setEditing] = useState(null); // { section, index, field }
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);
  const { showErrorToast } = useErrorToast();
  const [localData, setLocalData] = useState(data);

  const updateResume = useMutation(api.resumes.update);

  if (!resume.parsedData) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '40px 24px' }}>
        <div style={{ fontSize: '32px', marginBottom: '12px' }}>📄</div>
        <div style={{ fontWeight: 600, marginBottom: '8px' }}>No structured data</div>
        <p style={{ color: '#64748B', marginBottom: '20px', fontSize: '14px' }}>
          This resume was uploaded as a file but hasn&apos;t been parsed yet.<br />
          Re-upload it to extract the data automatically, or use the Create tab to enter your info manually.
        </p>
        <button className="btn btn-outline btn-sm" onClick={onClose}>Go Back</button>
      </div>
    );
  }

  const startEdit = (section, index, field, value) => {
    setEditing({ section, index, field });
    setEditValue(value || '');
  };

  const cancelEdit = () => {
    setEditing(null);
    setEditValue('');
  };

  const saveEdit = () => {
    if (!editing) return;
    const updated = JSON.parse(JSON.stringify(localData));
    const { section, index, field } = editing;

    if (section === 'personal_info') {
      updated.personal_info[field] = editValue;
    } else if (section === 'skills') {
      updated.skills = normalizeSkills(updated.skills);
      updated.skills[field] = editValue.split(',').map(s => s.trim()).filter(Boolean);
    } else if (section === 'experience' || section === 'education' || section === 'projects') {
      if (field === 'achievements') {
        updated[section][index].achievements = editValue.split('\n').filter(Boolean);
      } else if (field === 'technologies') {
        updated[section][index].technologies = editValue.split(',').map(s => s.trim()).filter(Boolean);
      } else if (section === 'education' && field === 'degree') {
        const inIdx = editValue.indexOf(' in ');
        if (inIdx !== -1) {
          updated[section][index].degree = editValue.substring(0, inIdx);
          updated[section][index].field = editValue.substring(inIdx + 4);
        } else {
          updated[section][index].degree = editValue;
          updated[section][index].field = '';
        }
      } else {
        updated[section][index][field] = editValue;
      }
    }

    setLocalData(updated);
    setEditing(null);
    setEditValue('');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateResume({ id: resume._id, parsedData: localData });
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Failed to save:', err);
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = JSON.stringify(localData) !== JSON.stringify(data);

  const handleExportPdf = () => {
    try {
      exportResumePdf(localData, resume.title || 'resume');
    } catch (err) {
      console.error('PDF export failed:', err);
      showErrorToast('PDF export failed. Please try again.');
    }
  };

  const stripDateDots = (str) =>
    str ? str.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\./gi, '$1') : str;

  const EditableField = ({ section, index, field, value, display }) => {
    const isEditing = editing?.section === section && editing?.index === index && editing?.field === field;

    if (isEditing) {
      const isMultiline = field === 'achievements';
      return (
        <div className="inline-edit">
          {isMultiline ? (
            <textarea
              className="form-textarea"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              rows={4}
              autoFocus
            />
          ) : (
            <input
              type="text"
              className="form-input"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              autoFocus
            />
          )}
          <div className="inline-edit-actions">
            <button className="btn-sm btn-save" onClick={saveEdit}>Save</button>
            <button className="btn-sm btn-cancel" onClick={cancelEdit}>Cancel</button>
          </div>
        </div>
      );
    }

    return (
      <span
        className="editable-field"
        onClick={() => startEdit(section, index, field, value)}
        title="Click to edit"
      >
        {display || value || '(empty)'}
      </span>
    );
  };

  const isEmpty = !localData.personal_info && !localData.education?.length && !localData.experience?.length && !localData.projects?.length && !localData.skills;

  return (
    <div className="resume-viewer">
      <div className="viewer-top-bar">
        <button className="back-arrow-btn" onClick={onClose}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M15 4L7 12L15 20" stroke="#3B9CF0" strokeWidth="3" strokeLinecap="square" strokeLinejoin="miter" />
          </svg>
        </button>
        <span style={{ fontWeight: 600, fontSize: '16px', color: '#1E293B' }}>{resume.title}</span>
      </div>

      {isEmpty && (
        <div className="card" style={{ textAlign: 'center', color: '#64748B', marginTop: '24px' }}>
          <p>This resume has no content yet. Upload or create a resume to get started.</p>
        </div>
      )}

      {localData.scores && (
        <div className="card">
          <div className="card-title">Score when saved</div>
          <ScoreDisplay scores={localData.scores} single />
        </div>
      )}

      {/* Personal Info */}
      {localData.personal_info && (
        <div className="preview-section">
          <div className="preview-section-title">Contact Information</div>
          <div className="preview-personal">
            <div className="preview-name">
              <EditableField section="personal_info" index={null} field="name" value={localData.personal_info.name} />
            </div>
            <div className="preview-contact-row">
              {['email', 'phone', 'linkedin', 'github'].map((f) => (
                localData.personal_info[f] ? (
                  <span key={f} className="contact-item">
                    <EditableField section="personal_info" index={null} field={f} value={localData.personal_info[f]} />
                  </span>
                ) : null
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Education */}
      {localData.education && localData.education.length > 0 && (
        <div className="preview-section">
          <div className="preview-section-title">Education</div>
          {localData.education.map((edu, i) => (
            <div key={i} className="preview-item">
              <div className="preview-item-header">
                <div>
                  <strong>
                    <EditableField section="education" index={i} field="institution" value={edu.institution} />
                  </strong>
                  {edu.location && (
                    <span className="preview-location"> — <EditableField section="education" index={i} field="location" value={edu.location} /></span>
                  )}
                </div>
                <div className="preview-dates">
                  <EditableField section="education" index={i} field="dates" value={stripDateDots(edu.dates)} />
                </div>
              </div>
              <div className="preview-item-sub">
                <em>
                  <span
                    className="editable-field"
                    onClick={() => startEdit('education', i, 'degree', [edu.degree, edu.field].filter(Boolean).join(' in '))}
                    title="Click to edit"
                  >
                    {[edu.degree, edu.field].filter(Boolean).join(' in ') || '(empty)'}
                  </span>
                </em>
              </div>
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
      {localData.experience && localData.experience.length > 0 && (
        <div className="preview-section">
          <div className="preview-section-title">Experience</div>
          {localData.experience.map((exp, i) => (
            <div key={i} className="preview-item">
              <div className="preview-item-header">
                <div>
                  <strong>
                    <EditableField section="experience" index={i} field="title" value={exp.title} />
                  </strong>
                  {exp.company && (
                    <span> — <EditableField section="experience" index={i} field="company" value={exp.company} /></span>
                  )}
                  {exp.location && (
                    <span className="preview-location"> — <EditableField section="experience" index={i} field="location" value={exp.location} /></span>
                  )}
                </div>
                <div className="preview-dates">
                  <EditableField section="experience" index={i} field="dates" value={stripDateDots(exp.dates)} />
                </div>
              </div>
              {exp.achievements && exp.achievements.length > 0 ? (
                <div className="editable-bullets" onClick={() => startEdit('experience', i, 'achievements', exp.achievements.join('\n'))}>
                  <ul className="preview-bullets">
                    {exp.achievements.map((a, j) => <li key={j}>{a}</li>)}
                  </ul>
                </div>
              ) : !(editing?.section === 'experience' && editing?.index === i && editing?.field === 'achievements') && (
                <AddBullets onClick={() => startEdit('experience', i, 'achievements', '')} />
              )}
              {editing?.section === 'experience' && editing?.index === i && editing?.field === 'achievements' && (
                <div className="inline-edit">
                  <textarea
                    className="form-textarea"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    rows={5}
                    placeholder="One bullet point per line"
                    autoFocus
                  />
                  <div className="inline-edit-actions">
                    <button className="btn-sm btn-save" onClick={saveEdit}>Save</button>
                    <button className="btn-sm btn-cancel" onClick={cancelEdit}>Cancel</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Projects */}
      {localData.projects && localData.projects.length > 0 && (
        <div className="preview-section">
          <div className="preview-section-title">Projects</div>
          {localData.projects.map((proj, i) => (
            <div key={i} className="preview-item">
              <div className="preview-item-header">
                <div>
                  <strong className={proj.link ? 'linked-name' : undefined}>
                    <EditableField section="projects" index={i} field="name" value={proj.name} />
                  </strong>
                  <LinkArrow url={proj.link} />
                  <span className="preview-tech"> | <EditableField section="projects" index={i} field="technologies" value={tidyLibraryNames(proj.technologies).join(', ')} /></span>
                </div>
                {proj.dates && (
                  <div className="preview-dates">
                    <EditableField section="projects" index={i} field="dates" value={stripDateDots(proj.dates)} />
                  </div>
                )}
              </div>
              {proj.achievements && proj.achievements.length > 0 ? (
                <div className="editable-bullets" onClick={() => startEdit('projects', i, 'achievements', proj.achievements.join('\n'))}>
                  <ul className="preview-bullets">
                    {proj.achievements.map((a, j) => <li key={j}>{a}</li>)}
                  </ul>
                </div>
              ) : proj.description ? (
                <div className="editable-bullets" onClick={() => startEdit('projects', i, 'description', proj.description)}>
                  <ul className="preview-bullets">
                    <li>{proj.description}</li>
                  </ul>
                </div>
              ) : !(editing?.section === 'projects' && editing?.index === i && editing?.field === 'achievements') && (
                <AddBullets onClick={() => startEdit('projects', i, 'achievements', '')} />
              )}
              {editing?.section === 'projects' && editing?.index === i && (editing?.field === 'achievements' || editing?.field === 'description') && (
                <div className="inline-edit">
                  <textarea
                    className="form-textarea"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    rows={4}
                    placeholder="One bullet point per line"
                    autoFocus
                  />
                  <div className="inline-edit-actions">
                    <button className="btn-sm btn-save" onClick={saveEdit}>Save</button>
                    <button className="btn-sm btn-cancel" onClick={cancelEdit}>Cancel</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Skills */}
      {localData.skills && (
        <div className="preview-section">
          <div className="preview-section-title">{skillsHeading(localData.skills)}</div>
          <div className="preview-skills">
            {orderedSkillEntries(localData.skills).map(([category, items]) => {
              if (!items || (Array.isArray(items) && items.length === 0)) return null;
              const displayItems = Array.isArray(items) ? items.join(', ') : items;
              if (!displayItems) return null;
              const label = skillLabel(category);
              return (
                <div key={category} className="preview-skill-row">
                  <strong>{label}:</strong>{' '}
                  <EditableField
                    section="skills"
                    index={null}
                    field={category}
                    value={Array.isArray(items) ? items.join(', ') : items}
                    display={displayItems}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="viewer-actions">
        {hasChanges && (
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        )}
        <button className="btn btn-outline" onClick={handleExportPdf} style={{ marginTop: hasChanges ? '8px' : '0' }}>
          Export PDF
        </button>
      </div>
    </div>
  );
}

export default ResumeViewer;
