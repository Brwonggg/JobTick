import { useState, useEffect } from 'react';
import DailyInsight from '../components/DailyInsight';

const TEMPLATES = [
  {
    id: 'cold-apply',
    category: 'Application',
    title: 'Cold Application Email',
    body: `Subject: Application for [Job Title] — [Your Name]

Dear [Hiring Manager / Recruiter Name],

I am writing to express my interest in the [Job Title] position at [Company Name]. I came across this opportunity on [Job Board / LinkedIn] and believe my background in [Your Field / Skill] makes me a strong fit for this role.

In my most recent role at [Previous Company], I [brief accomplishment relevant to the job]. I am particularly drawn to [Company Name] because [specific reason — mission, product, culture].

I have attached my resume for your review. I would welcome the opportunity to discuss how my experience aligns with your team's needs.

Thank you for your time and consideration.

Best regards,
[Your Name]
[Your Email]
[Your Phone Number]`,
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
[Your Name]
[Your LinkedIn URL]`,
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
[Your Name]
[Your Email]`,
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
[Your Name]
[Your Email]`,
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
[Your Name]
[Your Email]`,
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
[Your Name]
[Your Email]`,
  },
];

const CATEGORIES = ['All', 'Application', 'Outreach'];

const EMAIL_TIPS = [
  "Personalized subject lines get 26% more opens — mention the role by name.",
  "Follow up 5–7 days after applying — most candidates never do.",
  "Reaching out to a hiring manager directly can bypass the 300+ applicant pile.",
  "A referral makes you 4x more likely to get hired — ask someone inside today.",
  "Start cold emails with something specific about the company — generic intros get ignored.",
  "Keep outreach emails under 150 words — short emails get 50% more replies.",
  "The best time to send job-related emails is Tuesday through Thursday, 8–10 AM.",
  "Mention a mutual connection or shared interest — it doubles your response rate.",
  "End with a clear ask: 'Are you open to a 15-minute call?' beats vague closes.",
  "Proofread twice. A single typo in a cold email can cost you the opportunity.",
  "Use the hiring manager's name, not 'Dear Sir/Madam' — it shows you did your homework.",
  "Send a thank-you email within 24 hours of every interview — only 57% of candidates do.",
  "Attach your resume as a PDF, never a .doc — formatting stays consistent.",
  "Reference a recent company achievement in your email — it proves genuine interest.",
  "If you don't hear back, follow up once more after two weeks — persistence pays off.",
  "No reply after a week? Follow up. Got a reply? Keep the conversation warm every 2–3 weeks.",
];

function TemplatesScreen() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [copiedId, setCopiedId] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  useEffect(() => {
    if (!selectedTemplate) return;
    const handleEsc = (e) => { if (e.key === 'Escape') setSelectedTemplate(null); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleEsc);
    };
  }, [selectedTemplate]);

  const filtered = activeCategory === 'All'
    ? TEMPLATES
    : TEMPLATES.filter(t => t.category === activeCategory);

  const handleCopy = async (template) => {
    try {
      await navigator.clipboard.writeText(template.body);
      setCopiedId(template.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement('textarea');
      textarea.value = template.body;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedId(template.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="screen">
      <div className="templates-header">
        <h1 className="templates-title">Email Templates</h1>
        <p className="templates-subtitle">Copy, personalize, and send. Replace the [bracketed] placeholders with your details.</p>
      </div>

      <div className="templates-with-insight">
        <DailyInsight tips={EMAIL_TIPS} />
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
                  className={`template-copy-btn ${copiedId === template.id ? 'copied' : ''}`}
                  onClick={(e) => { e.stopPropagation(); handleCopy(template); }}
                >
                  {copiedId === template.id ? (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      Copied!
                    </>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                      </svg>
                      Copy
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {selectedTemplate && (
        <div className="template-overlay" onClick={() => setSelectedTemplate(null)}>
          <div className="template-detail" onClick={(e) => e.stopPropagation()}>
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
              className={`template-copy-btn ${copiedId === selectedTemplate.id ? 'copied' : ''}`}
              onClick={() => handleCopy(selectedTemplate)}
            >
              {copiedId === selectedTemplate.id ? (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                  </svg>
                  Copy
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
