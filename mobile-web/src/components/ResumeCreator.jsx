import { useState, useEffect, useCallback, useRef } from 'react';
import { useAction, useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import exportResumePdf from '../utils/exportResumePdf';
import SkillPicker from './SkillPicker';
import LinkArrow from './LinkArrow';
import AddBullets from './AddBullets';
import { pickProjectLink } from '../utils/links';
import { LANGUAGE_OPTIONS, TECHNOLOGY_GROUPS, LIBRARY_OPTIONS } from '../data/skillOptions';
import { useErrorToast, cleanErrorMessage } from '../hooks/useErrorToast';
import { EXTRA_KEYS, skillLabel, skillsHeading, orderedSkillEntries, normalizeSkills, tidyLibraryNames } from '../utils/skillSections';
import Cost from './Cost';

const STEPS = [
  {
    key: 'personal',
    label: 'Personal Details',
    fields: [
      { key: 'fullName', label: 'Full Name', type: 'text', required: true, placeholder: 'e.g. John Smith' },
      { key: 'email', label: 'Email', type: 'text', required: true, placeholder: 'e.g. john.smith@email.com' },
      { key: 'phone', label: 'Phone Number', type: 'text', required: true, placeholder: 'e.g. +65 9123 4567' },
      { key: 'linkedin', label: 'LinkedIn Profile (optional)', type: 'text', required: false, prefix: 'linkedin.com/in/', placeholder: 'johnsmith' },
      { key: 'github', label: 'GitHub Profile (optional)', type: 'text', required: false, prefix: 'github.com/', placeholder: 'johnsmith' },
    ],
  },
  {
    key: 'education',
    label: 'Education',
    fields: [
      { key: 'school', label: 'School Name', type: 'text', required: true, placeholder: 'e.g. Stanford University' },
      { key: 'location', label: 'Location', type: 'text', required: true, placeholder: 'e.g. Palo Alto, CA' },
      { key: 'degree', label: 'Degree', type: 'text', required: true, placeholder: 'e.g. Bachelor of Science in Computer Science' },
      { key: 'minor', label: 'Minor (optional)', type: 'text', required: false, placeholder: 'e.g. Mathematics' },
      { key: 'dates', label: 'Dates', type: 'text', required: true, placeholder: 'e.g. Aug 2019 - May 2023' },
      { key: 'gpa', label: 'GPA (optional)', type: 'text', required: false, placeholder: 'e.g. 3.85/4.0' },
      { key: 'honours', label: 'Academic Honours (optional)', type: 'text', required: false, placeholder: "e.g. First Class Honours, Dean's List (2023, 2024)" },
    ],
  },
  {
    key: 'experience',
    label: 'Experience',
    instructions: [
      'Add all your experiences — during tailoring, the top 3 most relevant will be selected for each job',
    ],
    fields: [
      { key: 'title', label: 'Job Title', type: 'text', required: true, placeholder: 'e.g. Software Engineering Intern' },
      { key: 'company', label: 'Company Name', type: 'text', required: true, placeholder: 'e.g. Meta' },
      { key: 'location', label: 'Location', type: 'text', required: true, placeholder: 'e.g. Menlo Park, CA' },
      { key: 'dates', label: 'Dates', type: 'text', required: true, placeholder: 'e.g. June 2022 - Aug 2022' },
      { key: 'description', label: 'Description & Achievements', type: 'textarea', required: true, placeholder: 'Use bullet points. Include:\n• Technologies and tools you used\n• Impact you made (with metrics)\n• Key achievements and responsibilities', rows: 6, helperText: 'Quantify your impact with numbers!' },
    ],
  },
  {
    key: 'projects',
    label: 'Projects',
    importInstructions: [
      'Paste your GitHub profile and tick up to 5 public repos to import — this page is optional',
      'Name, tech, links and a summary are filled in for you; you add your own numbers on the next page',
    ],
    instructions: [
      'Add all your projects — during tailoring, the top 3 most relevant will be selected for each job',
      'Add your own numbers in Impact 1 and 2 — they make the biggest difference',
    ],
    fields: [
      { key: 'name', label: 'Project Name', type: 'text', required: true, placeholder: 'e.g. JobTracker' },
      { key: 'technologies', label: 'Technologies Used', type: 'text', required: true, placeholder: 'e.g. React, Node.js, MongoDB, Docker' },
      { key: 'dates', label: 'Dates (optional)', type: 'text', required: false, placeholder: 'e.g. Aug 2022 - May 2023' },
      { key: 'links', label: 'Links (optional)', type: 'text', required: false, placeholder: 'GitHub, demo, or live URL' },
      { key: 'summary', label: 'What It Does', type: 'text', required: true, placeholder: 'e.g. Built a job application tracker with AI resume tailoring' },
      { key: 'impact1', label: 'Impact 1 (optional)', type: 'text', required: false, placeholder: 'e.g. Reached 500+ users within 3 months of launch' },
      { key: 'impact2', label: 'Impact 2 (optional)', type: 'text', required: false, placeholder: 'e.g. Cut page load time by 40% with code splitting' },
    ],
  },
  {
    key: 'skills',
    label: 'Skills, Awards & Interests',
    fields: [
      { key: 'languages', label: 'Programming Languages', type: 'text', required: true, placeholder: 'Add another language, press Enter', options: LANGUAGE_OPTIONS },
      { key: 'technologies', label: 'Technologies', type: 'text', required: false, placeholder: 'Add another technology, press Enter', options: TECHNOLOGY_GROUPS },
      { key: 'libraries', label: 'Libraries (optional)', type: 'text', required: false, placeholder: 'Add another library, press Enter', options: LIBRARY_OPTIONS },
      { key: 'certifications', label: 'Certifications (optional)', type: 'text', required: false, placeholder: 'e.g. AWS Certified Developer (2023)' },
      { key: 'honors_awards', label: 'Honors & Awards (optional)', type: 'text', required: false, placeholder: 'e.g. 1st Place HackMIT 2024, Google Code Jam Finalist' },
      { key: 'interests', label: 'Interests (optional)', type: 'text', required: false, placeholder: 'e.g. Rock Climbing, Chess, Specialty Coffee' },
    ],
  },
];

// Main language first, then GitHub topics, without repeats, max 4
const repoTechnologies = (repo) => {
  const seen = new Map();
  [repo.language, ...(repo.topics || []).map(t => t.replace(/-/g, ' '))]
    .filter(Boolean)
    .forEach(t => {
      const key = t.toLowerCase();
      if (!seen.has(key)) seen.set(key, t.charAt(0).toUpperCase() + t.slice(1));
    });
  return [...seen.values()].slice(0, 4);
};

// Grows a textbox to show all its text, including wrapped lines
const fitHeight = (el) => {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight + 4}px`; // 4px for the border
};

function ResumeCreator({ onComplete }) {
  const formatFromForm = useAction(api.resumes.formatFromForm);
  const { showErrorToast } = useErrorToast();
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    personal: {
      fullName: '',
      email: '',
      phone: '',
      linkedin: '',
      github: '',
    },
    education: [
      {
        school: '',
        location: '',
        degree: '',
        minor: '',
        dates: '',
        gpa: '',
        honours: '',
      },
    ],
    experience: [
      {
        title: '',
        company: '',
        location: '',
        dates: '',
        description: '',
      },
    ],
    projects: [
      {
        name: '',
        technologies: '',
        links: '',
        summary: '',
        impact1: '',
        impact2: '',
      },
    ],
    skills: {
      languages: '',
      technologies: '',
      libraries: '',
      certifications: '',
      honors_awards: '',
      interests: '',
    },
  });
  const [title, setTitle] = useState('My Resume');
  const masterResume = (useQuery(api.resumes.list) || []).find(r => r.isMaster && r.parsedData);
  const prefilled = useRef(false);
  const listRepos = useAction(api.githubActions.listRepos);
  const importRepos = useAction(api.githubActions.importRepos);
  const [ghTyped, setGhTyped] = useState(null); // null until the user edits the box
  // Defaults to the GitHub handle from Personal Details (itself prefilled from the master resume)
  const ghInput = ghTyped ?? (formData.personal.github ? `github.com/${formData.personal.github}` : '');
  const [ghBusy, setGhBusy] = useState(false);
  const [ghError, setGhError] = useState('');
  const [ghList, setGhList] = useState(null); // { owner, repos }
  const [ghPicked, setGhPicked] = useState([]);
  const [projectsPage, setProjectsPage] = useState('import'); // 'import' | 'form' (sub-pages of the Projects step)
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const [editing, setEditing] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadingTip, setLoadingTip] = useState(0);
  const [loadingTipAnim, setLoadingTipAnim] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const LOADING_TIPS = [
    'Analyzing your experience and skills...',
    'Structuring information professionally...',
    'Optimizing for ATS compatibility...',
    'Formatting sections and bullet points...',
    'Finalizing your resume...',
  ];

  const currentStep = STEPS[step];
  const isPreview = step === STEPS.length;
  const onImportPage = currentStep?.key === 'projects' && projectsPage === 'import';

  const handleNext = async () => {
    if (onImportPage) {
      if (ghPicked.length && !(await importGithubProjects())) return;
      setProjectsPage('form');
    } else if (step < STEPS.length - 1) {
      if (STEPS[step + 1].key === 'projects') setProjectsPage('import');
      setStep(step + 1);
    } else {
      handleGenerate();
    }
  };

  const handleBack = () => {
    if (isPreview) {
      setStep(STEPS.length - 1);
      setPreview(null);
    } else if (currentStep.key === 'projects' && projectsPage === 'form') {
      setProjectsPage('import');
    } else if (step > 0) {
      setStep(step - 1);
    }
  };

  const addExperience = () => {
    if (formData.experience.length >= 5) return;
    setFormData({
      ...formData,
      experience: [
        ...formData.experience,
        {
          title: '',
          company: '',
          location: '',
          dates: '',
          description: '',
        },
      ],
    });
  };

  const removeExperience = (index) => {
    if (formData.experience.length === 1) return; // Keep at least one
    setFormData({
      ...formData,
      experience: formData.experience.filter((_, i) => i !== index),
    });
  };

  // Once, when the master resume loads: prefill empty personal, education, experience and skills fields from it
  useEffect(() => {
    if (!masterResume || prefilled.current) return;
    prefilled.current = true;
    const data = masterResume.parsedData;
    const saved = data.formInputs;
    const info = data.personal_info || {};
    const stripUrl = (v, host) => (v || '').replace(new RegExp(`^(https?://)?(www\\.)?${host}`, 'i'), '').replace(/\/$/, '');
    const personal = saved?.personal || {
      fullName: info.name || '',
      email: info.email || '',
      phone: info.phone || '',
      linkedin: stripUrl(info.linkedin, 'linkedin\\.com/in/'),
      github: stripUrl(info.github, 'github\\.com/'),
    };
    const education = (saved?.education || (data.education || []).map(e => ({
      school: e.institution || '',
      location: e.location || '',
      degree: [e.degree, e.field].filter(Boolean).join(' in '),
      dates: e.dates || '',
    }))).slice(0, 5);
    const experience = saved?.experience || (data.experience || []).map(e => ({
      title: e.title || '',
      company: e.company || '',
      location: e.location || '',
      dates: e.dates || '',
      description: (e.achievements || []).map(a => `• ${a}`).join('\n') || e.description || '',
    }));
    // Read from the saved skills, so older and uploaded masters prefill too; extra categories fold into technologies
    const skills = Object.fromEntries(orderedSkillEntries(data.skills || {}).map(([k, v]) => [k, Array.isArray(v) ? v.join(', ') : v || '']));
    setFormData(prev => {
      const mergedSkills = { ...prev.skills };
      Object.keys(mergedSkills).forEach(k => { mergedSkills[k] = prev.skills[k] || skills[k] || ''; });
      const mergedPersonal = { ...prev.personal };
      Object.keys(mergedPersonal).forEach(k => { mergedPersonal[k] = prev.personal[k] || personal[k] || ''; });
      const mergedEducation = education.map((inc, i) => {
        const cur = prev.education[i] || {};
        const out = { school: '', location: '', degree: '', minor: '', dates: '', gpa: '', honours: '' };
        Object.keys(out).forEach(k => { out[k] = cur[k] || inc[k] || ''; });
        return out;
      });
      const mergedExperience = experience.map((inc, i) => {
        const cur = prev.experience[i] || {};
        const out = { title: '', company: '', location: '', dates: '', description: '' };
        Object.keys(out).forEach(k => { out[k] = cur[k] || inc[k] || ''; });
        return out;
      });
      return {
        ...prev,
        experience: mergedExperience.length ? [...mergedExperience, ...prev.experience.slice(mergedExperience.length)] : prev.experience,
        personal: mergedPersonal,
        skills: mergedSkills,
        education: mergedEducation.length ? [...mergedEducation, ...prev.education.slice(mergedEducation.length)] : prev.education,
      };
    });
  }, [masterResume]);

  const addEducation = () => {
    if (formData.education.length >= 5) return;
    setFormData({
      ...formData,
      education: [
        ...formData.education,
        {
          school: '',
          location: '',
          degree: '',
          minor: '',
          dates: '',
          gpa: '',
          honours: '',
        },
      ],
    });
  };

  const removeEducation = (index) => {
    if (formData.education.length === 1) return; // Keep at least one
    setFormData({
      ...formData,
      education: formData.education.filter((_, i) => i !== index),
    });
  };

  const loadGithubRepos = async () => {
    setGhError('');
    setGhBusy(true);
    try {
      const result = await listRepos({ profile: ghInput });
      setGhList(result);
      setGhPicked([]);
      if (result.repos.length === 0) setGhError('No public repositories found for that user.');
    } catch (err) {
      setGhError(cleanErrorMessage(err.message) || 'Could not load repositories.');
    } finally {
      setGhBusy(false);
    }
  };

  const toggleGhRepo = (name) => {
    setGhPicked(prev => prev.includes(name) ? prev.filter(n => n !== name) : prev.length < 5 ? [...prev, name] : prev);
  };

  const importGithubProjects = async () => {
    setGhError('');
    setGhBusy(true);
    try {
      const imported = await importRepos({ owner: ghList.owner, repos: ghPicked });
      setFormData(prev => {
        // Only the empty starter card is replaced; existing projects stay and repeats are skipped
        const kept = prev.projects.filter(p => Object.values(p).some(v => v));
        const fresh = imported
          .filter(p => !kept.some(k => k.links && p.links && k.links.split(', ')[0] === p.links.split(', ')[0]))
          .map(p => ({ ...p, dates: '', impact1: '', impact2: '' }));
        const all = [...kept, ...fresh].slice(0, 5);
        return { ...prev, projects: all.length ? all : prev.projects };
      });
      setGhPicked([]);
      return true;
    } catch (err) {
      setGhError(cleanErrorMessage(err.message) || 'Could not import repositories.');
      return false;
    } finally {
      setGhBusy(false);
    }
  };

  const addProject = () => {
    if (formData.projects.length >= 5) return;
    setFormData({
      ...formData,
      projects: [
        ...formData.projects,
        {
          name: '',
          technologies: '',
          links: '',
          summary: '',
          impact1: '',
          impact2: '',
        },
      ],
    });
  };

  const removeProject = (index) => {
    if (formData.projects.length === 1) return; // Keep at least one
    setFormData({
      ...formData,
      projects: formData.projects.filter((_, i) => i !== index),
    });
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    try {
      // Format personal details with labels for AI parsing
      const personalText = `Name: ${formData.personal.fullName}
Email: ${formData.personal.email}
Phone: ${formData.personal.phone}${formData.personal.linkedin ? `\nLinkedIn: linkedin.com/in/${formData.personal.linkedin}` : ''}${formData.personal.github ? `\nGitHub: github.com/${formData.personal.github}` : ''}`;

      // Format multiple education entries
      const educationText = formData.education.map(edu =>
        `${edu.school}, ${edu.location}
${edu.degree}${edu.minor ? `, Minor in ${edu.minor}` : ''}
${edu.dates}`
      ).join('\n\n---\n\n');

      // Format multiple experiences
      const experienceText = formData.experience.map(exp =>
        `${exp.title} | ${exp.company} | ${exp.location}
${exp.dates}

${exp.description}`
      ).join('\n\n---\n\n');

      // Format multiple projects
      const projectsText = formData.projects.map(proj =>
        `${proj.name}
${proj.technologies}${proj.dates ? `\n${proj.dates}` : ''}

${[proj.summary, proj.impact1, proj.impact2].map(l => (l || '').trim()).filter(Boolean).map(l => `- ${l}`).join('\n')}`
      ).join('\n\n---\n\n');

      const skillsText = `Languages: ${formData.skills.languages}${formData.skills.technologies ? `\nTechnologies: ${formData.skills.technologies}` : ''}${formData.skills.certifications ? `\nCertifications: ${formData.skills.certifications}` : ''}`;

      const parsedData = await formatFromForm({
        personalText,
        educationText,
        experienceText,
        projectsText,
        skillsText,
      });
      // Libraries, awards and interests skip the AI and are added exactly as typed
      for (const key of ['libraries', ...EXTRA_KEYS]) {
        const items = formData.skills[key].split(',').map(s => s.trim()).filter(Boolean);
        if (items.length) parsedData.skills = { ...parsedData.skills, [key]: items };
      }
      // GPA and academic honours skip the AI: one bullet per school, exactly as typed.
      // Matched by position, so only when the AI kept the same number of entries.
      if (parsedData.education?.length === formData.education.length) {
        parsedData.education = parsedData.education.map((edu, i) => {
          const gpa = (formData.education[i].gpa || '').trim();
          const honours = (formData.education[i].honours || '').trim();
          const gpaPart = !gpa ? '' : /gpa/i.test(gpa) ? gpa : `GPA: ${gpa}`;
          const bullet = [gpaPart, honours].filter(Boolean).join(' | ');
          return { ...edu, achievements: bullet ? [bullet] : [] };
        });
      }
      // Links skip the AI. Matched by position, so only when the AI kept the same number of projects.
      if (parsedData.projects?.length === formData.projects.length) {
        parsedData.projects = parsedData.projects.map((proj, i) => ({ ...proj, link: pickProjectLink(formData.projects[i].links) }));
      }
      // Keep the exact form entries so a later resume can autofill from this one
      parsedData.formInputs = { personal: formData.personal, education: formData.education, experience: formData.experience };
      setPreview({ parsed_data: parsedData, title });
      setStep(STEPS.length);
    } catch (err) {
      setError(cleanErrorMessage(err.message) || 'Failed to generate resume. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (section, index, field, currentValue) => {
    setEditing({ section, index, field });
    // Bullets are edited one per line, matching how they are split on save
    const separator = field === 'achievements' ? '\n' : ', ';
    setEditValue(Array.isArray(currentValue) ? currentValue.join(separator) : (currentValue || ''));
  };

  const handleEditSave = () => {
    if (!editing || !preview) return;
    const updated = { ...preview };
    const data = { ...updated.parsed_data };

    if (editing.section === 'personal_info') {
      data.personal_info = { ...data.personal_info, [editing.field]: editValue };
    } else if (editing.section === 'skills') {
      const skills = normalizeSkills(data.skills);
      skills[editing.field] = editValue.split(',').map(s => s.trim()).filter(Boolean);
      data.skills = skills;
    } else {
      const items = [...(data[editing.section] || [])];
      if (editing.index !== undefined && items[editing.index]) {
        if (editing.field === 'achievements') {
          items[editing.index][editing.field] = editValue.split('\n').map(s => s.trim()).filter(Boolean);
        } else if (editing.field === 'technologies') {
          items[editing.index][editing.field] = editValue.split(',').map(s => s.trim()).filter(Boolean);
        } else if (editing.field === 'degree') {
          // The box holds the whole line ("degree in field"), so it is all saved as the degree
          items[editing.index].degree = editValue;
          items[editing.index].field = '';
        } else {
          items[editing.index][editing.field] = editValue;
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

  const handleKeyDown = (e, isMultiline = false) => {
    if (e.key === 'Escape') {
      handleEditCancel();
    } else if (e.key === 'Enter' && !isMultiline) {
      e.preventDefault();
      handleEditSave();
    }
  };

  // Helper to render editable field (input or display)
  const renderEditableField = (section, index, field, value, isMultiline = false, className = 'editable', displayElement = 'span') => {
    const isEditing = editing?.section === section && editing?.index === index && editing?.field === field;

    if (isEditing) {
      const InputComponent = isMultiline ? 'textarea' : 'input';
      return (
        <InputComponent
          type={isMultiline ? undefined : 'text'}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleEditSave}
          onKeyDown={(e) => handleKeyDown(e, isMultiline)}
          autoFocus
          className={`${className} inline-edit-${isMultiline ? 'textarea' : 'input'}`}
          rows={isMultiline ? 4 : undefined}
        />
      );
    }

    const DisplayElement = displayElement;
    return (
      <DisplayElement
        className={className}
        onClick={() => startEdit(section, index, field, value)}
        title="Click to edit"
      >
        {value}
      </DisplayElement>
    );
  };

  const handleSave = async () => {
    if (!preview) return;
    setSaving(true);
    try {
      // The resume was already saved when created, just notify parent
      setSaved(true);
      if (onComplete) {
        onComplete({ ...preview, title });
      }
    } catch (err) {
      setError('Failed to save resume.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportPdf = () => {
    if (!preview?.parsed_data) return;
    try {
      exportResumePdf(preview.parsed_data, title || 'resume');
    } catch (err) {
      console.error('PDF export failed:', err);
      showErrorToast('PDF export failed. Please try again.');
    }
  };

  const renderField = (field, stepKey) => {
    const value = formData[stepKey][field.key] || '';
    const handleChange = (e) => {
      setFormData({
        ...formData,
        [stepKey]: {
          ...formData[stepKey],
          [field.key]: e.target.value,
        },
      });
    };

    return (
      <div key={field.key} className="form-field">
        <label className="field-label">
          {field.label}
          {field.required && <span className="required-indicator">*</span>}
        </label>
        {field.options ? (
          <SkillPicker
            value={value}
            options={field.options}
            placeholder={field.placeholder}
            onChange={(v) => setFormData({ ...formData, [stepKey]: { ...formData[stepKey], [field.key]: v } })}
          />
        ) : field.type === 'textarea' ? (
          <textarea
            className="form-textarea"
            value={value}
            onChange={handleChange}
            placeholder={field.placeholder}
            rows={field.rows || 4}
          />
        ) : field.prefix ? (
          <div className="input-with-prefix">
            <span className="input-prefix">{field.prefix}</span>
            <input
              type="text"
              className="form-input input-no-left-radius"
              value={value}
              onChange={handleChange}
              placeholder={field.placeholder}
            />
          </div>
        ) : (
          <input
            type="text"
            className="form-input"
            value={value}
            onChange={handleChange}
            placeholder={field.placeholder}
          />
        )}
        {field.helperText && (
          <div className="field-helper-text">{field.helperText}</div>
        )}
      </div>
    );
  };

  const renderFieldForEducation = (field, educationIndex) => {
    const value = formData.education[educationIndex][field.key] || '';
    const handleChange = (e) => {
      const updatedEducation = [...formData.education];
      updatedEducation[educationIndex][field.key] = e.target.value;
      setFormData({
        ...formData,
        education: updatedEducation,
      });
    };

    return (
      <div key={field.key} className="form-field">
        <label className="field-label">
          {field.label}
          {field.required && <span className="required-indicator">*</span>}
        </label>
        {field.type === 'textarea' ? (
          <textarea
            className="form-textarea"
            value={value}
            onChange={handleChange}
            placeholder={field.placeholder}
            rows={field.rows || 4}
          />
        ) : (
          <input
            type="text"
            className="form-input"
            value={value}
            onChange={handleChange}
            placeholder={field.placeholder}
          />
        )}
        {field.helperText && (
          <div className="field-helper-text">{field.helperText}</div>
        )}
      </div>
    );
  };

  const renderFieldForExperience = (field, experienceIndex) => {
    const value = formData.experience[experienceIndex][field.key] || '';
    const handleChange = (e) => {
      const updatedExperiences = [...formData.experience];
      updatedExperiences[experienceIndex][field.key] = e.target.value;
      setFormData({
        ...formData,
        experience: updatedExperiences,
      });
    };

    return (
      <div key={field.key} className="form-field">
        <label className="field-label">
          {field.label}
          {field.required && <span className="required-indicator">*</span>}
        </label>
        {field.type === 'textarea' ? (
          <textarea
            className="form-textarea"
            value={value}
            onChange={handleChange}
            placeholder={field.placeholder}
            rows={field.rows || 4}
          />
        ) : (
          <input
            type="text"
            className="form-input"
            value={value}
            onChange={handleChange}
            placeholder={field.placeholder}
          />
        )}
        {field.helperText && (
          <div className="field-helper-text">{field.helperText}</div>
        )}
      </div>
    );
  };

  const renderFieldForProject = (field, projectIndex) => {
    const value = formData.projects[projectIndex][field.key] || '';
    const handleChange = (e) => {
      const updatedProjects = [...formData.projects];
      updatedProjects[projectIndex][field.key] = e.target.value;
      setFormData({
        ...formData,
        projects: updatedProjects,
      });
    };

    return (
      <div key={field.key} className="form-field">
        <label className="field-label">
          {field.label}
          {field.required && <span className="required-indicator">*</span>}
        </label>
        {field.type === 'textarea' ? (
          <textarea
            className="form-textarea"
            value={value}
            onChange={handleChange}
            placeholder={field.placeholder}
            rows={field.rows || 4}
          />
        ) : (
          <input
            type="text"
            className="form-input"
            value={value}
            onChange={handleChange}
            placeholder={field.placeholder}
          />
        )}
        {field.helperText && (
          <div className="field-helper-text">{field.helperText}</div>
        )}
      </div>
    );
  };

  const canProceed = () => {
    if (!currentStep || !currentStep.fields) return false;
    if (onImportPage) return true; // optional page

    if (currentStep.key === 'education') {
      // Check all education entries have required fields filled
      return formData.education.every(edu => {
        const requiredFields = currentStep.fields.filter(f => f.required);
        return requiredFields.every(field => {
          const value = edu[field.key];
          return value && value.trim().length > 0;
        });
      });
    }

    if (currentStep.key === 'experience') {
      // Check all experiences have required fields filled
      return formData.experience.every(exp => {
        const requiredFields = currentStep.fields.filter(f => f.required);
        return requiredFields.every(field => {
          const value = exp[field.key];
          return value && value.trim().length > 0;
        });
      });
    }

    if (currentStep.key === 'projects') {
      // Check all projects have required fields filled
      return formData.projects.every(proj => {
        const requiredFields = currentStep.fields.filter(f => f.required);
        return requiredFields.every(field => {
          const value = proj[field.key];
          return value && value.trim().length > 0;
        });
      });
    }

    const stepData = formData[currentStep.key];
    const requiredFields = currentStep.fields.filter(f => f.required);

    return requiredFields.every(field => {
      const value = stepData[field.key];
      return value && value.trim().length > 0;
    });
  };

  // Handle Ctrl+Enter to proceed to next step
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !isPreview && !loading && !ghBusy && canProceed()) {
        e.preventDefault();
        handleNext();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [step, formData, isPreview, loading, projectsPage, ghPicked, ghBusy]);

  // Loading tip rotation animation
  useEffect(() => {
    if (!loading) return;

    setLoadingTip(0);
    setLoadingTipAnim('entering');
    setTimeout(() => setLoadingTipAnim(''), 500);

    const tipInterval = setInterval(() => {
      setLoadingTipAnim('exiting');

      setTimeout(() => {
        setLoadingTip(prev => (prev + 1) % LOADING_TIPS.length);
        setLoadingTipAnim('entering');
        setTimeout(() => setLoadingTipAnim(''), 500);
      }, 500);
    }, 3000);

    return () => clearInterval(tipInterval);
  }, [loading]);

  // Loading state
  if (loading) {
    return (
      <div className="resume-creator">
        <div className="creator-loading">
          <div className="spinner"></div>
          <p className="creator-loading-title">Generating your resume...</p>
          <div className="tailor-tip-container">
            <p className={`tailor-tip-text ${loadingTipAnim}`}>
              {LOADING_TIPS[loadingTip]}
            </p>
          </div>
          <div className="tailor-loading-progress">
            {LOADING_TIPS.map((_, i) => (
              <div key={i} className={`tailor-progress-dot ${i <= loadingTip ? 'active' : ''}`} />
            ))}
          </div>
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
              {data.personal_info.name && (
                editing?.section === 'personal_info' && editing?.field === 'name' ? (
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={handleEditSave}
                    onKeyDown={(e) => handleKeyDown(e, false)}
                    autoFocus
                    className="preview-name inline-edit-input"
                  />
                ) : (
                  <div
                    className="preview-name editable"
                    onClick={() => startEdit('personal_info', null, 'name', data.personal_info.name)}
                    title="Click to edit"
                  >
                    {data.personal_info.name}
                  </div>
                )
              )}
              <div className="preview-contact-row">
                {data.personal_info.email && (
                  editing?.section === 'personal_info' && editing?.field === 'email' ? (
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={handleEditSave}
                      onKeyDown={(e) => handleKeyDown(e, false)}
                      autoFocus
                      size={Math.max(editValue.length + 2, 15)}
                      className="inline-edit-input"
                    />
                  ) : (
                    <span
                      className="editable"
                      onClick={() => startEdit('personal_info', null, 'email', data.personal_info.email)}
                      title="Click to edit email"
                    >
                      {data.personal_info.email}
                    </span>
                  )
                )}
                {data.personal_info.phone && (
                  <>
                    {data.personal_info.email && ' | '}
                    {editing?.section === 'personal_info' && editing?.field === 'phone' ? (
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={handleEditSave}
                        onKeyDown={(e) => handleKeyDown(e, false)}
                        autoFocus
                        size={Math.max(editValue.length + 2, 12)}
                        className="inline-edit-input"
                      />
                    ) : (
                      <span
                        className="editable"
                        onClick={() => startEdit('personal_info', null, 'phone', data.personal_info.phone)}
                        title="Click to edit phone"
                      >
                        {data.personal_info.phone}
                      </span>
                    )}
                  </>
                )}
                {data.personal_info.linkedin && (
                  <>
                    {(data.personal_info.email || data.personal_info.phone) && ' | '}
                    {editing?.section === 'personal_info' && editing?.field === 'linkedin' ? (
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={handleEditSave}
                        onKeyDown={(e) => handleKeyDown(e, false)}
                        autoFocus
                        size={Math.max(editValue.length + 2, 20)}
                        className="inline-edit-input"
                      />
                    ) : (
                      <span
                        className="editable"
                        onClick={() => startEdit('personal_info', null, 'linkedin', data.personal_info.linkedin)}
                        title="Click to edit LinkedIn"
                      >
                        {data.personal_info.linkedin}
                      </span>
                    )}
                  </>
                )}
                {data.personal_info.github && (
                  <>
                    {(data.personal_info.email || data.personal_info.phone || data.personal_info.linkedin) && ' | '}
                    {editing?.section === 'personal_info' && editing?.field === 'github' ? (
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={handleEditSave}
                        onKeyDown={(e) => handleKeyDown(e, false)}
                        autoFocus
                        size={Math.max(editValue.length + 2, 20)}
                        className="inline-edit-input"
                      />
                    ) : (
                      <span
                        className="editable"
                        onClick={() => startEdit('personal_info', null, 'github', data.personal_info.github)}
                        title="Click to edit GitHub"
                      >
                        {data.personal_info.github}
                      </span>
                    )}
                  </>
                )}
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
                    {editing?.section === 'education' && editing?.index === i && editing?.field === 'institution' ? (
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={handleEditSave}
                        onKeyDown={(e) => handleKeyDown(e, false)}
                        autoFocus
                        size={Math.max(editValue.length + 2, 20)}
                        className="inline-edit-input"
                        style={{ fontWeight: 'bold' }}
                      />
                    ) : (
                      <strong
                        className="editable"
                        onClick={() => startEdit('education', i, 'institution', edu.institution)}
                        title="Click to edit institution"
                      >
                        {edu.institution}
                      </strong>
                    )}
                    {edu.location && (
                      <span className="preview-location">
                        {' — '}
                        {editing?.section === 'education' && editing?.index === i && editing?.field === 'location' ? (
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={handleEditSave}
                            onKeyDown={(e) => handleKeyDown(e, false)}
                            autoFocus
                            size={Math.max(editValue.length + 2, 15)}
                            className="inline-edit-input"
                          />
                        ) : (
                          <span
                            className="editable"
                            onClick={() => startEdit('education', i, 'location', edu.location)}
                            title="Click to edit location"
                          >
                            {edu.location}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                  {edu.dates && (
                    editing?.section === 'education' && editing?.index === i && editing?.field === 'dates' ? (
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={handleEditSave}
                        onKeyDown={(e) => handleKeyDown(e, false)}
                        autoFocus
                        size={Math.max(editValue.length + 2, 18)}
                        className="preview-dates inline-edit-input"
                      />
                    ) : (
                      <div
                        className="preview-dates editable"
                        onClick={() => startEdit('education', i, 'dates', edu.dates)}
                        title="Click to edit dates"
                      >
                        {edu.dates}
                      </div>
                    )
                  )}
                </div>
                {(edu.degree || edu.field) && (
                  editing?.section === 'education' && editing?.index === i && editing?.field === 'degree' ? (
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={handleEditSave}
                      onKeyDown={(e) => handleKeyDown(e, false)}
                      autoFocus
                      size={Math.max(editValue.length + 2, 30)}
                      className="preview-item-sub inline-edit-input"
                      style={{ fontStyle: 'italic' }}
                    />
                  ) : (
                    <div
                      className="preview-item-sub editable"
                      onClick={() => startEdit('education', i, 'degree', [edu.degree, edu.field].filter(Boolean).join(' in '))}
                      title="Click to edit degree"
                    >
                      <em>{[edu.degree, edu.field].filter(Boolean).join(' in ')}</em>
                    </div>
                  )
                )}
                {(
                  editing?.section === 'education' && editing?.index === i && editing?.field === 'achievements' ? (
                    <textarea
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={handleEditSave}
                      onKeyDown={(e) => handleKeyDown(e, true)}
                      autoFocus
                      ref={el => fitHeight(el)}
                      className="inline-edit-textarea"
                      style={{ width: '100%', marginTop: '4px' }}
                    />
                  ) : !edu.achievements?.length ? (
                    <AddBullets onClick={() => startEdit('education', i, 'achievements', [])} />
                  ) : (
                    <ul className="preview-bullets">
                      {edu.achievements.map((a, j) => (
                        <li
                          key={j}
                          className="editable"
                          onClick={() => startEdit('education', i, 'achievements', edu.achievements)}
                          title="Click to edit achievements"
                        >
                          {a}
                        </li>
                      ))}
                    </ul>
                  )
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
                    {editing?.section === 'experience' && editing?.index === i && editing?.field === 'title' ? (
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={handleEditSave}
                        onKeyDown={(e) => handleKeyDown(e, false)}
                        autoFocus
                        size={Math.max(editValue.length + 2, 20)}
                        className="inline-edit-input"
                        style={{ fontWeight: 'bold' }}
                      />
                    ) : (
                      <strong
                        className="editable"
                        onClick={() => startEdit('experience', i, 'title', exp.title)}
                        title="Click to edit title"
                      >
                        {exp.title}
                      </strong>
                    )}
                    {exp.company && (
                      <span>
                        {' — '}
                        {editing?.section === 'experience' && editing?.index === i && editing?.field === 'company' ? (
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={handleEditSave}
                            onKeyDown={(e) => handleKeyDown(e, false)}
                            autoFocus
                            size={Math.max(editValue.length + 2, 15)}
                            className="inline-edit-input"
                          />
                        ) : (
                          <span
                            className="editable"
                            onClick={() => startEdit('experience', i, 'company', exp.company)}
                            title="Click to edit company"
                          >
                            {exp.company}
                          </span>
                        )}
                      </span>
                    )}
                    {exp.location && (
                      <span className="preview-location">
                        {', '}
                        {editing?.section === 'experience' && editing?.index === i && editing?.field === 'location' ? (
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={handleEditSave}
                            onKeyDown={(e) => handleKeyDown(e, false)}
                            autoFocus
                            size={Math.max(editValue.length + 2, 15)}
                            className="inline-edit-input"
                          />
                        ) : (
                          <span
                            className="editable"
                            onClick={() => startEdit('experience', i, 'location', exp.location)}
                            title="Click to edit location"
                          >
                            {exp.location}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                  {exp.dates && (
                    editing?.section === 'experience' && editing?.index === i && editing?.field === 'dates' ? (
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={handleEditSave}
                        onKeyDown={(e) => handleKeyDown(e, false)}
                        autoFocus
                        size={Math.max(editValue.length + 2, 18)}
                        className="preview-dates inline-edit-input"
                      />
                    ) : (
                      <div
                        className="preview-dates editable"
                        onClick={() => startEdit('experience', i, 'dates', exp.dates)}
                        title="Click to edit dates"
                      >
                        {exp.dates}
                      </div>
                    )
                  )}
                </div>
                {(
                  editing?.section === 'experience' && editing?.index === i && editing?.field === 'achievements' ? (
                    <textarea
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={handleEditSave}
                      onKeyDown={(e) => handleKeyDown(e, true)}
                      autoFocus
                      ref={el => fitHeight(el)}
                      className="inline-edit-textarea"
                      style={{ width: '100%', marginTop: '4px' }}
                    />
                  ) : !exp.achievements?.length ? (
                    <AddBullets onClick={() => startEdit('experience', i, 'achievements', [])} />
                  ) : (
                    <ul className="preview-bullets">
                      {exp.achievements.map((a, j) => (
                        <li
                          key={j}
                          className="editable"
                          onClick={() => startEdit('experience', i, 'achievements', exp.achievements)}
                          title="Click to edit achievements"
                        >
                          {a}
                        </li>
                      ))}
                    </ul>
                  )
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
                    {editing?.section === 'projects' && editing?.index === i && editing?.field === 'name' ? (
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={handleEditSave}
                        onKeyDown={(e) => handleKeyDown(e, false)}
                        autoFocus
                        size={Math.max(editValue.length + 2, 20)}
                        className="inline-edit-input"
                        style={{ fontWeight: 'bold' }}
                      />
                    ) : (
                      <strong
                        className={proj.link ? 'editable linked-name' : 'editable'}
                        onClick={() => startEdit('projects', i, 'name', proj.name)}
                        title="Click to edit project name"
                      >
                        {proj.name}
                      </strong>
                    )}
                    <LinkArrow url={proj.link} />
                    {proj.technologies && proj.technologies.length > 0 && (
                      <span className="preview-tech">
                        {' | '}
                        {editing?.section === 'projects' && editing?.index === i && editing?.field === 'technologies' ? (
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={handleEditSave}
                            onKeyDown={(e) => handleKeyDown(e, false)}
                            autoFocus
                            size={Math.max(editValue.length + 2, 25)}
                            className="inline-edit-input"
                          />
                        ) : (
                          <span
                            className="editable"
                            onClick={() => startEdit('projects', i, 'technologies', proj.technologies)}
                            title="Click to edit technologies"
                          >
                            {tidyLibraryNames(proj.technologies).join(', ')}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                  {proj.dates && (
                    editing?.section === 'projects' && editing?.index === i && editing?.field === 'dates' ? (
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={handleEditSave}
                        onKeyDown={(e) => handleKeyDown(e, false)}
                        autoFocus
                        size={Math.max(editValue.length + 2, 18)}
                        className="preview-dates inline-edit-input"
                      />
                    ) : (
                      <div
                        className="preview-dates editable"
                        onClick={() => startEdit('projects', i, 'dates', proj.dates)}
                        title="Click to edit dates"
                      >
                        {proj.dates}
                      </div>
                    )
                  )}
                </div>
                {(
                  editing?.section === 'projects' && editing?.index === i && editing?.field === 'achievements' ? (
                    <textarea
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={handleEditSave}
                      onKeyDown={(e) => handleKeyDown(e, true)}
                      autoFocus
                      ref={el => fitHeight(el)}
                      className="inline-edit-textarea"
                      style={{ width: '100%', marginTop: '4px' }}
                    />
                  ) : !proj.achievements?.length ? (
                    <AddBullets onClick={() => startEdit('projects', i, 'achievements', [])} />
                  ) : (
                    <ul className="preview-bullets">
                      {proj.achievements.map((a, j) => (
                        <li
                          key={j}
                          className="editable"
                          onClick={() => startEdit('projects', i, 'achievements', proj.achievements)}
                          title="Click to edit achievements"
                        >
                          {a}
                        </li>
                      ))}
                    </ul>
                  )
                )}
              </div>
            ))}
          </div>
        )}

        {/* Skills */}
        {data.skills && (
          <div className="preview-section">
            <div className="preview-section-title">{skillsHeading(data.skills)}</div>
            <div className="preview-skills">
              {orderedSkillEntries(data.skills).map(([category, items]) => {
                if (!items || (Array.isArray(items) && items.length === 0)) return null;
                const displayItems = Array.isArray(items) ? items.join(', ') : items;
                if (!displayItems) return null;
                const label = skillLabel(category);
                return (
                  <div key={category} className="preview-skill-row">
                    <strong>{label}:</strong>{' '}
                    {editing?.section === 'skills' && editing?.field === category ? (
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={handleEditSave}
                        onKeyDown={(e) => handleKeyDown(e, false)}
                        autoFocus
                        size={Math.max(editValue.length + 2, 30)}
                        className="inline-edit-input"
                      />
                    ) : (
                      <span
                        className="editable"
                        onClick={() => startEdit('skills', null, category, items)}
                        title={`Click to edit ${label}`}
                      >
                        {displayItems}
                      </span>
                    )}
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
          <button className="btn btn-outline" onClick={handleExportPdf}>
            Export PDF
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
      <div className={`creator-top-row ${!currentStep.instructions ? 'no-guidance' : ''}`}>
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
            Step {step + 1} of {STEPS.length}: {currentStep.label}{onImportPage ? ' · Import' : ''}
          </p>
        </div>

        {currentStep.instructions && (
          <div className="creator-guidance">
            <div className="creator-include">
              <div className="creator-section-title">Include:</div>
              <ul className="creator-section-list">
                {(onImportPage ? currentStep.importInstructions : currentStep.instructions).map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            {currentStep.example && (
              <div className="creator-example-box">
                <div className="creator-section-title">Example:</div>
                <pre className="creator-example">{currentStep.example}</pre>
              </div>
            )}
          </div>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {currentStep.key === 'education' ? (
        <div className="creator-form-fields">
          {formData.education.map((edu, index) => (
            <div key={index} className="experience-entry">
              {index > 0 && <h3 className="experience-number">Education #{index + 1}</h3>}
              {currentStep.fields.map(field => renderFieldForEducation(field, index))}
              {index > 0 && (
                <button
                  className="remove-experience-btn-icon"
                  onClick={() => setDeleteConfirm({ type: 'education', index })}
                  type="button"
                  title="Delete"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                    <line x1="10" y1="11" x2="10" y2="17"/>
                    <line x1="14" y1="11" x2="14" y2="17"/>
                  </svg>
                </button>
              )}
            </div>
          ))}
          {formData.education.length < 5 && (
            <button className="btn btn-outline add-experience-btn" onClick={addEducation} type="button">
              + Add Another Education
            </button>
          )}
        </div>
      ) : currentStep.key === 'experience' ? (
        <div className="creator-form-fields">
          {formData.experience.map((exp, index) => (
            <div key={index} className="experience-entry">
              {index > 0 && <h3 className="experience-number">Experience #{index + 1}</h3>}
              {currentStep.fields.map(field => renderFieldForExperience(field, index))}
              {index > 0 && (
                <button
                  className="remove-experience-btn-icon"
                  onClick={() => setDeleteConfirm({ type: 'experience', index })}
                  type="button"
                  title="Delete"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                    <line x1="10" y1="11" x2="10" y2="17"/>
                    <line x1="14" y1="11" x2="14" y2="17"/>
                  </svg>
                </button>
              )}
            </div>
          ))}
          {formData.experience.length < 5 && (
            <button className="btn btn-outline add-experience-btn" onClick={addExperience} type="button">
              + Add Another Experience
            </button>
          )}
        </div>
      ) : onImportPage ? (
        <div className="creator-form-fields">
          <div className="experience-entry">
            <div className="form-field">
              <label className="field-label">Import from GitHub (optional)<Cost tool="github_import" each /></label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  className="form-input"
                  value={ghInput}
                  onChange={(e) => setGhTyped(e.target.value)}
                  placeholder="github.com/username"
                />
                <button className="btn creator-btn-blue" type="button" onClick={loadGithubRepos} disabled={ghBusy || !ghInput.trim()}>
                  {ghBusy && !ghList ? 'Loading...' : 'Find repos'}
                </button>
              </div>
            </div>
            {ghError && <div className="alert alert-error">{ghError}</div>}
            {ghBusy && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px 0' }}>
                <div className="spinner" style={{ width: '40px', height: '40px' }}></div>
                <p className="creator-step-label">{ghPicked.length ? 'Importing your projects...' : 'Finding repos...'}</p>
              </div>
            )}
            {!ghBusy && ghList && ghList.repos.length > 0 && (
              <>
                <p className="creator-step-label" aria-live="polite">
                  {ghPicked.length < 5 ? `Choose up to 5 projects (${ghPicked.length} selected)` : 'Maximum of 5 projects selected'}
                </p>
                <div className="repo-grid">
                  {ghList.repos.map(r => {
                    const picked = ghPicked.includes(r.name);
                    const tech = repoTechnologies(r);
                    return (
                      <label key={r.name} className={`repo-card${picked ? ' selected' : ''}`}>
                        <input type="checkbox" checked={picked} disabled={!picked && ghPicked.length >= 5} onChange={() => toggleGhRepo(r.name)} />
                        <span className="repo-name">{r.name}</span>
                        <span className="repo-check" aria-hidden="true">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                        </span>
                        {tech.length > 0 && (
                          <span className="repo-tech">{tech.map(t => <span key={t}>{t}</span>)}</span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      ) : currentStep.key === 'projects' ? (
        <div className="creator-form-fields">
          {formData.projects.map((proj, index) => (
            <div key={index} className="experience-entry">
              {formData.projects.length > 1 && <h3 className="experience-number">Project #{index + 1}</h3>}
              {currentStep.fields.map(field => renderFieldForProject(field, index))}
              {index > 0 && (
                <button
                  className="remove-experience-btn-icon"
                  onClick={() => setDeleteConfirm({ type: 'project', index })}
                  type="button"
                  title="Delete"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                    <line x1="10" y1="11" x2="10" y2="17"/>
                    <line x1="14" y1="11" x2="14" y2="17"/>
                  </svg>
                </button>
              )}
            </div>
          ))}
          {formData.projects.length < 5 && (
            <button className="btn btn-outline add-experience-btn" onClick={addProject} type="button">
              + Add Another Project
            </button>
          )}
        </div>
      ) : (
        <div className="creator-form-fields">
          {currentStep.fields && currentStep.fields.map(field => renderField(field, currentStep.key))}
        </div>
      )}

      <div className="creator-actions">
        {step > 0 && (
          <button className="btn btn-outline creator-btn-back" onClick={handleBack}>
            Back
          </button>
        )}
        <button
          className={`btn btn-primary creator-btn-next${step === STEPS.length - 1 ? " creator-btn-generate" : ""}`}
          onClick={handleNext}
          disabled={!canProceed() || ghBusy}
        >
          {step === STEPS.length - 1 ? <>Generate Resume<Cost tool="form_format" /></> : 'Next'}
        </button>
      </div>

      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Confirm Delete</div>
            <p style={{ color: '#64748B', margin: '12px 0' }}>
              Are you sure you want to remove this {deleteConfirm.type}? This cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button className="btn btn-outline btn-sm" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button
                className="btn btn-sm"
                style={{ background: '#DC2626', color: 'white', border: 'none' }}
                onClick={() => {
                  if (deleteConfirm.type === 'education') removeEducation(deleteConfirm.index);
                  else if (deleteConfirm.type === 'experience') removeExperience(deleteConfirm.index);
                  else if (deleteConfirm.type === 'project') removeProject(deleteConfirm.index);
                  setDeleteConfirm(null);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ResumeCreator;
