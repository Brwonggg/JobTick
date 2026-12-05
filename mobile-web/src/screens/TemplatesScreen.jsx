import { useState, useEffect, useCallback } from 'react';
import { useQuery, useAction } from 'convex/react';
import { api as convexApi } from '../../convex/_generated/api';
import exportResumePdf from '../utils/exportResumePdf';
import { useErrorToast } from '../hooks/useErrorToast';
import Cost from '../components/Cost';

/* ── mobile detection hook (shared pattern) ── */
function useIsMobile() {
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 768);
  useEffect(() => {
    const mql = window.matchMedia('(max-width: 768px)');
    const handler = (e) => setMobile(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);
  return mobile;
}

const TEMPLATES = [
  {
    id: 'cold-apply',
    category: 'Application',
    title: 'Cold Application Email',
    body: `Subject: Application for [Job Title] — [Your Name]

Dear [Hiring Manager / Recruiter Name],

I am writing to express my interest in the [Job Title] position at [Company Name]. I came across this opportunity on [Job Board / LinkedIn] and believe my background in [Your Field / Skill] makes me a strong fit for this role.

In my most recent role at [Previous Company], I [brief accomplishment relevant to the job]. I am particularly drawn to [Company Name] because [What Draws You to the Company].

I have attached my resume for your review. I would welcome the opportunity to discuss how my experience aligns with your team's needs.

Thank you for your time and consideration.

Best regards,
[Your Name]`,
  },
  {
    id: 'alumni-outreach',
    category: 'Outreach',
    title: 'Alumni Outreach',
    body: `Subject: Fellow [University Name] Alum — Quick Question

Hi [Alumni Name],

My name is [Your Name], and I am a fellow [University Name] graduate (Class of [Year], [Major]). I came across your profile on LinkedIn and was impressed by your work at [Their Company] in [Their Role / Department].

I am currently exploring opportunities in [industry or role], and I would love to hear about your experience at [Their Company] and any advice you might have for someone looking to break into the field.

Would you be open to a brief 15–20 minute chat at your convenience? I am happy to work around your schedule.

Thank you for your time — I truly appreciate it.

Best regards,
[Your Name]`,
  },
  {
    id: 'coffee-chat',
    category: 'Outreach',
    title: 'Coffee Chat Request',
    body: `Subject: Would Love to Connect — [Your Field / Interest]

Hi [Name],

I hope this message finds you well. My name is [Your Name], and I am currently [your current role or status — e.g., a final-year student at X, a professional transitioning into Y].

I have been following [Their Company / Their Work] and am genuinely impressed by [specific detail — a project, product, article, talk]. I would love the chance to learn more about your experience and any insights you might have for someone in my position.

Would you be open to a brief virtual coffee chat? I am flexible with timing and happy to keep it to 15–20 minutes.

Thank you so much for considering — I really appreciate your time.

Warm regards,
[Your Name]`,
  },
  {
    id: 'linkedin-recruiter',
    category: 'Outreach',
    title: 'LinkedIn Recruiter Outreach',
    body: `Hello [Recruiter Name],

I hope this email finds you well, my name is [First Last] and we connected on LinkedIn yesterday. I noticed on your profile that [insert interesting observation] (e.g. you've worked in diverse fields from being a reporter and dance choreographer to now a [X Company] Recruiter).

[Insert specific question you want to ask them] As someone who is currently looking to land a role in this field, would you be able to share any insights on how I could effectively pursue my curiosities such as you did?

For a bit of background, I am a 4th-year Business student searching for a summer 2025 internship. I recently applied to the [insert position] role and was wondering if you were open to discussing the details of the position?

I'd love to learn more about [insert X Company name]'s culture as a whole. Thank you and have a great rest of your day!

Best,
[First Last]`,
  },
  {
    id: 'conversation-starters',
    category: 'Outreach',
    title: 'Conversation Starters & Subject Lines',
    body: `Subject Line Options:
- "Coffee Chat Request for Summer 2025 [X] Roles"
- "Learning About Your Experience with [X] Company"

Conversation Starters:
- "I saw on your profile that you worked in [X] field, and I wanted to learn more about it."
- "I came across a LinkedIn post of yours where you mentioned the importance of [X]. I'd love to discuss it further with you because..."
- "I see that you like to do [X] as a hobby in your free time. How did you get into it?"`,
  },
  {
    id: 'referral-request',
    category: 'Outreach',
    title: 'Referral Request',
    body: `Subject: Referral Request — [Job Title] at [Company Name]

Hi [Contact Name],

I hope you are doing well! I noticed that [Company Name] has an opening for a [Job Title] position, and given your experience at the company, I wanted to reach out.

I believe my background in [relevant skill / experience] aligns well with the role, and I have already submitted my application through [channel]. If you feel comfortable, I would be grateful for a referral or any insights you could share about the team or hiring process.

I have attached my resume for reference. Please let me know if there is anything I can do in return.

Thank you so much — I really appreciate your support.

Best regards,
[Your Name]`,
  },
  {
    id: 'spray-pray-networking',
    category: 'Outreach',
    title: 'Spray & Pray Networking',
    body: `Subject: Learning More About [Company Name] — [Your Name]

Hi [Contact Name],

I hope you are doing well. My name is [Your Name], and I am a [Your Current Role / Status] at [University Name] with a strong interest in [Industry / Field].

One of the qualities that stands out to me about [Company Name] is its commitment to [What Draws You to the Company]. Given your success, I wanted to reach out and learn more about how [Relevant Topic] has played a role in your career and the key steps you have taken to achieve your success at the firm.

Would you be available for a quick call this week? I would be happy to work around your schedule. I have attached my resume for more context on my background.

Best regards,
[Your Name]`,
  },
  {
    id: 'targeted-outreach',
    category: 'Outreach',
    title: 'Targeted Outreach',
    body: `Subject: Fellow [Common Ground] — Coffee Chat Request

Hi [Contact Name],

My name is [Your Name] and I am currently a [Your Current Role / Status] at [University Name] studying [Major]. As someone who [Shared Connection or Common Ground], I wanted to learn more about your experience at [Company Name] and how you found your interest in [Industry / Field].

Would you be available for a coffee chat this week to speak about your experience at the firm? I understand you must be busy, but I would be more than happy to find a time that works best for your schedule.

I have attached my resume for your reference. I look forward to hearing back from you soon.

[Your Name]
[University Name]
[LinkedIn URL] | [Email Address] | [Phone Number]`,
  },
  {
    id: 'follow-up',
    category: 'Application',
    title: 'Follow-Up After Applying',
    body: `Subject: Following Up — [Job Title] Application

Dear [Hiring Manager / Recruiter Name],

I hope this message finds you well. I recently submitted my application for the [Job Title] position at [Company Name] on [Date Applied], and I wanted to follow up to reiterate my interest in the role.

I am enthusiastic about the opportunity to contribute to [specific project, team, or initiative at the company]. My experience in [relevant skill or area] has prepared me to [specific value you can add].

I understand you are likely reviewing many applications. Please do not hesitate to reach out if you need any additional information from me. I look forward to hearing from you.

Best regards,
[Your Name]`,
  },
  {
    id: 'post-interview',
    category: 'Application',
    title: 'Thank You After Interview',
    body: `Subject: Thank You — [Job Title] Interview

Dear [Interviewer Name],

Thank you for taking the time to speak with me today about the [Job Title] role at [Company Name]. I truly enjoyed learning more about the team and the exciting work you are doing in [specific area discussed].

Our conversation reinforced my enthusiasm for this opportunity. I was particularly excited to hear about [specific topic from the interview]. I believe my experience in [relevant skill] would allow me to make a meaningful contribution.

Please feel free to reach out if there is anything else I can provide. I look forward to the next steps.

Best regards,
[Your Name]`,
  },
];

const CATEGORIES = ['All', 'Application', 'Outreach'];

function mentionsResume(body) {
  const lower = body.toLowerCase();
  return lower.includes('attached my resume') || lower.includes('resume for reference');
}

function titleCase(str) {
  return str.replace(/\b\w/g, c => c.toUpperCase());
}

function extractPlaceholders(body) {
  const matches = body.match(/\[([^\]]+)\]/g) || [];
  const seen = new Set();
  return matches.reduce((acc, m) => {
    const name = m.slice(1, -1);
    if (!seen.has(name)) { seen.add(name); acc.push(name); }
    return acc;
  }, []);
}


function TemplatesScreen() {
  const isMobile = useIsMobile();
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [fillingTemplate, setFillingTemplate] = useState(null);
  const [placeholderValues, setPlaceholderValues] = useState({});
  const [polishing, setPolishing] = useState(false);
  const { showErrorToast } = useErrorToast();
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [previewEmail, setPreviewEmail] = useState(null);
  const [copied, setCopied] = useState(false);
  const resumes = useQuery(convexApi.resumes.list) || [];
  const polishEmail = useAction(convexApi.templates.polishEmail);

  useEffect(() => {
    if (!selectedTemplate && !fillingTemplate) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        if (fillingTemplate) { setFillingTemplate(null); setPlaceholderValues({}); setSelectedResumeId(''); }
        else setSelectedTemplate(null);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleEsc);
    };
  }, [selectedTemplate, fillingTemplate]);

  const filtered = activeCategory === 'All'
    ? TEMPLATES
    : TEMPLATES.filter(t => t.category === activeCategory);

  const handleUseTemplate = (template) => {
    const placeholders = extractPlaceholders(template.body);
    const initial = {};
    placeholders.forEach(p => { initial[p] = ''; });

    // Pre-fill from master resume where we're confident about the mapping
    const master = resumes.find(r => r.isMaster);
    if (master?.parsedData) {
      const pd = master.parsedData;
      const prefill = {};

      const name = pd.personal_info?.name;
      if (name) {
        prefill['Your Name'] = name;
        prefill['First Last'] = name;
      }

      const edu = pd.education?.[0];
      const field = edu?.field
        || (edu?.degree?.match(/\bin\s+(.+)/i)?.[1]);
      if (field) {
        prefill['Your Field / Skill'] = field;
        prefill['Major'] = field;
      }
      if (edu?.institution) {
        prefill['University Name'] = edu.institution;
      }
      if (edu?.dates) {
        const yearMatch = edu.dates.match(/(\d{4})\s*$/);
        if (yearMatch) prefill['Year'] = yearMatch[1];
      }

      const EDU_KEYWORDS = /university|college|institute|school of|polytechnic|academia/i;
      const institutionNames = (pd.education || [])
        .map(e => e.institution?.toLowerCase()).filter(Boolean);
      const isEducation = (company) => {
        const c = company.toLowerCase();
        return EDU_KEYWORDS.test(c)
          || institutionNames.some(inst => c.includes(inst) || inst.includes(c));
      };
      const realExp = (pd.experience || []).find(
        e => e.company && !isEducation(e.company)
      );
      if (realExp) {
        prefill['Previous Company'] = realExp.company;
      }

      for (const [key, val] of Object.entries(prefill)) {
        if (key in initial && val) initial[key] = val;
      }
    }

    setPlaceholderValues(initial);
    setFillingTemplate(template);
  };

  const TITLE_CASE_FIELDS = new Set([
    'Your Name', 'Hiring Manager / Recruiter Name', 'Company Name',
    'Previous Company', 'Alumni Name', 'Contact Name', 'Interviewer Name',
    'Recruiter Name', 'First Last', 'Name', 'Their Company',
  ]);

  const NIL_VALUES = new Set(['nil', 'n/a', 'none', 'na', '-', 'x']);
  const NIL_MARKER = '__NIL__';

  const handleSendEmail = async () => {
    let filled = fillingTemplate.body;
    Object.entries(placeholderValues).forEach(([key, value]) => {
      const trimmed = value.trim().toLowerCase();
      if (NIL_VALUES.has(trimmed)) {
        filled = filled.split('[' + key + ']').join(NIL_MARKER);
      } else {
        const formatted = TITLE_CASE_FIELDS.has(key) ? titleCase(value) : value.toLowerCase();
        filled = filled.split('[' + key + ']').join(formatted);
      }
    });
    // Remove sentences containing nil markers, not whole lines
    filled = filled
      .split(/(?<=\.)\s+/)
      .filter(sentence => !sentence.includes(NIL_MARKER))
      .join(' ')
      .replace(/\n{3,}/g, '\n\n');

    // Polish grammar via AI, fall back to raw text on error
    setPolishing(true);
    try {
      const res = await polishEmail({ emailText: filled });
      filled = res.polished_text;
    } catch (err) {
      // Use unpolished text if API fails, and say why
      showErrorToast(err.message);
    }
    setPolishing(false);

    let subject = '';
    let body = filled;
    const subjectMatch = filled.match(/^Subject:\s*(.+)/m);
    if (subjectMatch) {
      subject = subjectMatch[1].trim();
      body = filled.replace(/^Subject:\s*.+\n?\n?/m, '').trim();
    }

    if (isMobile) {
      // Mobile: show preview instead of opening Gmail
      setPreviewEmail({ subject, body });
      setCopied(false);
      setPolishing(false);
      return;
    }

    // Desktop: open in Gmail (unchanged)
    const gmailUrl = 'https://mail.google.com/mail/?view=cm&su=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    if (selectedResumeId) {
      const resume = resumes.find(r => r._id === selectedResumeId);
      if (resume?.parsedData) {
        exportResumePdf(resume.parsedData, resume.title || 'resume');
      }
    }
    window.open(gmailUrl, '_blank');
    setFillingTemplate(null);
    setPlaceholderValues({});
    setSelectedResumeId('');
  };

  const allFilled = Object.values(placeholderValues).every(v => v.trim() !== '');

  return (
    <div className="screen">
      <div className="templates-header">
      </div>

      <div className="templates-main">
          <div className="templates-filter-tabs">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                className={`templates-filter-btn ${activeCategory === cat ? 'active' : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat === 'All' ? 'All Templates' : cat}
              </button>
            ))}
          </div>

          <div className="templates-grid">
            {filtered.map(template => (
              <div key={template.id} className="template-card" onClick={() => setSelectedTemplate(template)} style={{ cursor: 'pointer' }}>
                <div className="template-card-header">
                  <span className={`template-card-category ${template.category === 'Application' ? 'cat-application' : 'cat-outreach'}`}>
                    {template.category}
                  </span>
                </div>
                <h3 className="template-card-title">{template.title}</h3>
                <pre className="template-card-body">{template.body}</pre>
                <button
                  className="template-use-btn"
                  onClick={(e) => { e.stopPropagation(); handleUseTemplate(template); }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                    <polyline points="22,6 12,13 2,6"/>
                  </svg>
                  Use Template
                </button>
              </div>
            ))}
          </div>
      </div>

      {selectedTemplate && (
        <div className="template-overlay" onClick={() => setSelectedTemplate(null)}>
          <div className="template-detail" onClick={(e) => e.stopPropagation()}>
            <button className="template-detail-back" onClick={() => setSelectedTemplate(null)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
              </svg>
            </button>
            <button className="template-detail-close" onClick={() => setSelectedTemplate(null)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
            <div className="template-card-header">
              <span className={`template-card-category ${selectedTemplate.category === 'Application' ? 'cat-application' : 'cat-outreach'}`}>
                {selectedTemplate.category}
              </span>
            </div>
            <h3 className="template-detail-title">{selectedTemplate.title}</h3>
            <pre className="template-detail-body">{selectedTemplate.body}</pre>
            <button
              className="template-use-btn"
              onClick={() => handleUseTemplate(selectedTemplate)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
              Use Template
            </button>
          </div>
        </div>
      )}

      {fillingTemplate && (
        <div className="template-overlay" onClick={() => { setFillingTemplate(null); setPlaceholderValues({}); setSelectedResumeId(''); }}>
          <div className="template-detail template-fill-modal" onClick={(e) => e.stopPropagation()}>
            <button className="template-detail-close" onClick={() => { setFillingTemplate(null); setPlaceholderValues({}); setSelectedResumeId(''); }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
            <h3 className="template-detail-title">{fillingTemplate.title}</h3>
            <p className="template-fill-subtitle">Fill in the details below to personalize your email</p>
            <div className="template-fill-form">
              {extractPlaceholders(fillingTemplate.body).map(placeholder => (
                <div key={placeholder} className="template-fill-field">
                  <label className="template-fill-label">{titleCase(placeholder)}</label>
                  <input
                    type="text"
                    className="template-fill-input"
                    placeholder={'Enter ' + placeholder.toLowerCase()}
                    value={placeholderValues[placeholder] || ''}
                    onChange={(e) => setPlaceholderValues(prev => ({ ...prev, [placeholder]: e.target.value }))}
                  />
                </div>
              ))}
            </div>
            {mentionsResume(fillingTemplate.body) && (
              <div className="template-fill-field">
                <label className="template-fill-label">Attach Resume</label>
                {resumes.length > 0 ? (
                  <select
                    className="template-fill-input"
                    value={selectedResumeId}
                    onChange={(e) => setSelectedResumeId(e.target.value)}
                  >
                    <option value="">None</option>
                    {resumes.map(r => (
                      <option key={r._id} value={r._id}>{r.title}</option>
                    ))}
                  </select>
                ) : (
                  <p style={{ color: '#888', fontSize: '0.85rem', margin: 0 }}>No resumes uploaded yet</p>
                )}
              </div>
            )}
            <button
              className={'template-send-btn' + (!allFilled || polishing ? ' disabled' : '') + (polishing ? ' loading' : '')}
              disabled={!allFilled || polishing}
              onClick={handleSendEmail}
            >
              {polishing ? (
                <>
                  <span className="template-send-spinner" />
                  Polishing...
                </>
              ) : isMobile ? (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                  Preview Email
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13"/>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                  </svg>
                  Open in Gmail
                </>
              )}
              {!polishing && <Cost tool="email_polish" />}
            </button>
          </div>
        </div>
      )}

      {/* Mobile email preview overlay */}
      {previewEmail && (
        <div className="template-overlay" onClick={() => { setPreviewEmail(null); setFillingTemplate(null); setPlaceholderValues({}); setSelectedResumeId(''); }}>
          <div className="template-detail" onClick={(e) => e.stopPropagation()}>
            <button className="template-detail-back" onClick={() => setPreviewEmail(null)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
              </svg>
            </button>
            <button className="template-detail-close" onClick={() => { setPreviewEmail(null); setFillingTemplate(null); setPlaceholderValues({}); setSelectedResumeId(''); }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
            {fillingTemplate && (
              <div className="template-card-header">
                <span className={`template-card-category ${fillingTemplate.category === 'Application' ? 'cat-application' : 'cat-outreach'}`}>
                  {fillingTemplate.category}
                </span>
              </div>
            )}
            <h3 className="template-detail-title">{fillingTemplate?.title || 'Email Preview'}</h3>
            {previewEmail.subject && (
              <p style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', margin: '8px 0 4px' }}>
                Subject: {previewEmail.subject}
              </p>
            )}
            <pre className="template-detail-body">{previewEmail.body}</pre>
            <button
              className="template-send-btn"
              onClick={async () => {
                const text = (previewEmail.subject ? 'Subject: ' + previewEmail.subject + '\n\n' : '') + previewEmail.body;
                try {
                  await navigator.clipboard.writeText(text);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  // fallback: select text
                  const ta = document.createElement('textarea');
                  ta.value = text;
                  document.body.appendChild(ta);
                  ta.select();
                  document.execCommand('copy');
                  document.body.removeChild(ta);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }
              }}
            >
              {copied ? (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                  </svg>
                  Copy to Clipboard
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default TemplatesScreen;
