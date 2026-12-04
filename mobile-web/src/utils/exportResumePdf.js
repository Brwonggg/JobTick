/**
 * Export resume data to PDF matching Jake Ryan LaTeX template.
 * Port of backend/app/services/resume_export.py export_to_pdf().
 *
 * Layout: Letter size, Times font family, all black text.
 * - Name: 24pt bold centered
 * - Contact: 10.5pt centered, pipe-separated
 * - Section headers: 11.5pt uppercase with full-width rule
 * - Two-column: content left (72%), dates right (28%)
 * - Bullets: indented with bullet character
 */
import { jsPDF } from 'jspdf';
import { EXTRA_KEYS, skillLabel, skillsHeading, orderedSkillEntries, tidyLibraryNames } from './skillSections';
import { toUrl } from './links';

// Page constants (letter size in pt: 612 x 792)
const PAGE_W = 612;
const MARGIN_LEFT = 36; // 0.5 inch
const MARGIN_RIGHT = 36;
const MARGIN_TOP = 22; // 0.3 inch
const MARGIN_BOTTOM = 22;
const CONTENT_INDENT = 8; // indent section content beneath headers
const USABLE_W = PAGE_W - MARGIN_LEFT - MARGIN_RIGHT;
const LEFT_COL = USABLE_W * 0.72;

/**
 * Normalize date strings: replace hyphens with en dash, abbreviate months.
 */
function normalizeDate(dateStr) {
  if (!dateStr || !dateStr.trim()) return dateStr || '';
  const monthMap = {
    january: 'Jan', february: 'Feb', march: 'Mar', april: 'Apr',
    may: 'May', june: 'June', july: 'July', august: 'Aug',
    september: 'Sep', october: 'Oct', november: 'Nov', december: 'Dec',
    sept: 'Sep', jan: 'Jan', feb: 'Feb', mar: 'Mar', apr: 'Apr',
    aug: 'Aug', sep: 'Sep', oct: 'Oct', nov: 'Nov', dec: 'Dec',
  };
  let result = dateStr.replace(/\s*[-–—]\s*/g, ' – ');
  for (const [full, abbr] of Object.entries(monthMap)) {
    result = result.replace(new RegExp(`\\b${full}\\.?(?!\\w)`, 'gi'), abbr);
  }
  return result.trim();
}

/**
 * Word-wrap text to fit within a given width (pt).
 * Returns array of lines.
 */
function wrapText(doc, text, maxWidth) {
  if (!text) return [];
  return doc.splitTextToSize(text, maxWidth);
}

/**
 * Build a regex that matches any tech term from skills/technologies in parsedData.
 * Returns null if no terms found.
 */
function buildTechRegex(parsedData) {
  const terms = new Set();
  const skills = parsedData.skills || {};
  for (const [key, items] of Object.entries(skills)) {
    if (EXTRA_KEYS.includes(key)) continue; // awards and interests are not tech terms
    const list = Array.isArray(items) ? items : String(items).split(',');
    list.forEach(t => { const s = t.trim(); if (s.length > 1) terms.add(s); });
  }
  for (const proj of (parsedData.projects || [])) {
    (proj.technologies || []).forEach(t => { const s = t.trim(); if (s.length > 1) terms.add(s); });
  }
  if (terms.size === 0) return null;
  const sorted = [...terms].sort((a, b) => b.length - a.length);
  const escaped = sorted.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`\\b(${escaped.join('|')})\\b`, 'i');
}

/**
 * Draw text in the current font. With a URL it is also underlined and clickable.
 */
function drawLinked(doc, text, x, y, url) {
  doc.text(text, x, y);
  if (!url) return;
  const width = doc.getTextWidth(text);
  const size = doc.getFontSize();
  doc.setLineWidth(0.5);
  doc.setDrawColor(0, 0, 0);
  doc.line(x, y + 1.5, x + width, y + 1.5);
  doc.link(x, y - size * 0.8, width, size, { url });
}

/**
 * Draw a two-column row: left text and right-aligned text.
 * Supports bold/italic via font switching before calling this.
 * Returns the new Y position after drawing.
 */
function drawTwoCol(doc, leftText, rightText, y, leftFont, rightFont, fontSize) {
  const lineHeight = fontSize * 1.2;

  // Draw right text first (right-aligned)
  if (rightText) {
    doc.setFont('times', rightFont || 'normal');
    doc.setFontSize(fontSize);
    const rw = doc.getTextWidth(rightText);
    doc.text(rightText, PAGE_W - MARGIN_RIGHT - rw, y);
  }

  // Draw left text (may wrap)
  if (leftText) {
    doc.setFont('times', leftFont || 'normal');
    doc.setFontSize(fontSize);
    const lines = wrapText(doc, leftText, LEFT_COL);
    for (const line of lines) {
      doc.text(line, MARGIN_LEFT, y);
      y += lineHeight;
    }
    return y;
  }

  return y + lineHeight;
}

/**
 * Draw a section header (uppercase title + horizontal rule).
 * Returns new Y position.
 */
function drawSectionHeader(doc, title, y) {
  y += 10; // space before
  doc.setFont('times', 'bold');
  doc.setFontSize(11.5);
  doc.text(title.toUpperCase(), MARGIN_LEFT, y);
  y += 2;
  doc.setLineWidth(0.75);
  doc.setDrawColor(0, 0, 0);
  doc.line(MARGIN_LEFT, y, PAGE_W - MARGIN_RIGHT, y);
  y += 14;
  return y;
}

/**
 * Draw a bullet point. Returns new Y position.
 * Optional techRegex: if provided, tech terms in the text are rendered bold.
 */
function drawBullet(doc, text, y, techRegex) {
  const fontSize = 11;
  const lineHeight = fontSize * 1.2;
  const bulletIndent = MARGIN_LEFT + CONTENT_INDENT + 18;
  const maxWidth = USABLE_W - CONTENT_INDENT - 18 - 4;

  doc.setFont('times', 'normal');
  doc.setFontSize(fontSize);

  // Bullet character
  doc.text('\u2022', MARGIN_LEFT + CONTENT_INDENT + 10, y);

  // Wrap bullet text (using normal font as baseline for line breaks)
  const lines = wrapText(doc, text, maxWidth);
  for (const line of lines) {
    if (y > 792 - MARGIN_BOTTOM - 20) {
      doc.addPage();
      y = MARGIN_TOP;
    }
    if (techRegex) {
      // Render line with bold tech terms inline
      const parts = line.split(techRegex); // capturing group: odd indices are tech matches
      let x = bulletIndent;
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (!part) continue;
        doc.setFont('times', i % 2 === 1 ? 'bold' : 'normal');
        doc.setFontSize(fontSize);
        doc.text(part, x, y);
        x += doc.getTextWidth(part);
      }
    } else {
      doc.text(line, bulletIndent, y);
    }
    y += lineHeight;
  }
  return y;
}

/**
 * Check if we need a new page, add one if so.
 */
function checkPage(doc, y, needed = 30) {
  if (y > 792 - MARGIN_BOTTOM - needed) {
    doc.addPage();
    return MARGIN_TOP;
  }
  return y;
}

/**
 * Generate and download a PDF from resume parsedData.
 *
 * @param {object} parsedData - The resume data object
 * @param {string} [title='resume'] - Filename for the download
 */
export default function exportResumePdf(parsedData, title = 'resume') {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  let y = MARGIN_TOP;

  const personal = parsedData.personal_info || {};
  const techRegex = buildTechRegex(parsedData);

  // === Name (24pt, bold, centered) ===
  if (personal.name) {
    doc.setFont('times', 'bold');
    doc.setFontSize(24);
    const nameWidth = doc.getTextWidth(personal.name);
    doc.text(personal.name, (PAGE_W - nameWidth) / 2, y + 22);
    y += 28;
  }

  // === Contact line (10.5pt, centered, pipe-separated) ===
  const contactParts = [];
  for (const field of ['phone', 'email', 'linkedin', 'github']) {
    const text = personal[field];
    if (!text) continue;
    let url = '';
    if (field === 'email') url = `mailto:${text.trim()}`;
    else if (field !== 'phone') url = toUrl(text);
    contactParts.push({ text, url });
  }
  if (contactParts.length) {
    doc.setFont('times', 'normal');
    doc.setFontSize(10.5);
    const cw = doc.getTextWidth(contactParts.map(p => p.text).join(' | '));
    let x = (PAGE_W - cw) / 2;
    contactParts.forEach(({ text, url }, i) => {
      if (i > 0) {
        doc.text(' | ', x, y + 12);
        x += doc.getTextWidth(' | ');
      }
      drawLinked(doc, text, x, y + 12, url);
      x += doc.getTextWidth(text);
    });
    y += 20;
  }

  // === Education ===
  const education = parsedData.education || [];
  if (education.length) {
    y = drawSectionHeader(doc, 'EDUCATION', y);
    for (let i = 0; i < education.length; i++) {
      const edu = education[i];
      y = checkPage(doc, y);

      // Row 1: Institution (bold) | Location (right)
      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      doc.text(edu.institution || '', MARGIN_LEFT + CONTENT_INDENT, y);
      if (edu.location) {
        doc.setFont('times', 'normal');
        const lw = doc.getTextWidth(edu.location);
        doc.text(edu.location, PAGE_W - MARGIN_RIGHT - lw, y);
      }
      y += 13;

      // Row 2: Degree in Field (italic) | Dates (italic, right)
      const degreeParts = [edu.degree, edu.field].filter(Boolean);
      const degreeStr = degreeParts.join(' in ');
      const dates = normalizeDate(edu.dates || '');
      if (degreeStr || dates) {
        doc.setFont('times', 'italic');
        doc.setFontSize(11);
        if (degreeStr) doc.text(degreeStr, MARGIN_LEFT + CONTENT_INDENT, y);
        if (dates) {
          const dw = doc.getTextWidth(dates);
          doc.text(dates, PAGE_W - MARGIN_RIGHT - dw, y);
        }
        y += 13;
      }

      // Achievements
      if (edu.achievements && edu.achievements.length) {
        for (const a of edu.achievements) {
          y = checkPage(doc, y);
          y = drawBullet(doc, a, y);
        }
      }

      if (i < education.length - 1) y += 2;
    }
  }

  // === Experience ===
  const experience = parsedData.experience || [];
  if (experience.length) {
    y = checkPage(doc, y, 40);
    y = drawSectionHeader(doc, 'EXPERIENCE', y);
    for (let i = 0; i < experience.length; i++) {
      const exp = experience[i];
      y = checkPage(doc, y);

      // Row 1: Title (bold) | Dates (right)
      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      doc.text(exp.title || '', MARGIN_LEFT + CONTENT_INDENT, y);
      const expDates = normalizeDate(exp.dates || '');
      if (expDates) {
        doc.setFont('times', 'normal');
        const dw = doc.getTextWidth(expDates);
        doc.text(expDates, PAGE_W - MARGIN_RIGHT - dw, y);
      }
      y += 13;

      // Row 2: Company (italic) | Location (italic, right)
      if (exp.company || exp.location) {
        doc.setFont('times', 'italic');
        doc.setFontSize(11);
        if (exp.company) doc.text(exp.company, MARGIN_LEFT + CONTENT_INDENT, y);
        if (exp.location) {
          const lw = doc.getTextWidth(exp.location);
          doc.text(exp.location, PAGE_W - MARGIN_RIGHT - lw, y);
        }
        y += 13;
      }

      // Achievements
      if (exp.achievements && exp.achievements.length) {
        for (const a of exp.achievements) {
          y = checkPage(doc, y);
          y = drawBullet(doc, a, y, techRegex);
        }
      }

      if (i < experience.length - 1) y += 3;
    }
  }

  // === Projects ===
  const projects = parsedData.projects || [];
  if (projects.length) {
    y = checkPage(doc, y, 40);
    y = drawSectionHeader(doc, 'PROJECTS', y);
    for (let i = 0; i < projects.length; i++) {
      const proj = projects[i];
      y = checkPage(doc, y);

      // Row: Name (bold) | Tech (italic) — Dates (right)
      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      let leftX = MARGIN_LEFT + CONTENT_INDENT;
      drawLinked(doc, proj.name || '', leftX, y, toUrl(proj.link));
      leftX += doc.getTextWidth(proj.name || '') + 4;

      if (proj.technologies && proj.technologies.length) {
        doc.setFont('times', 'normal');
        const sep = ' | ';
        doc.text(sep, leftX, y);
        leftX += doc.getTextWidth(sep);
        doc.setFont('times', 'italic');
        const techStr = tidyLibraryNames(proj.technologies).join(', ');
        doc.text(techStr, leftX, y);
      }

      const projDates = normalizeDate(proj.dates || '');
      if (projDates) {
        doc.setFont('times', 'normal');
        const dw = doc.getTextWidth(projDates);
        doc.text(projDates, PAGE_W - MARGIN_RIGHT - dw, y);
      }
      y += 13;

      // Achievements
      if (proj.achievements && proj.achievements.length) {
        for (const a of proj.achievements) {
          y = checkPage(doc, y);
          y = drawBullet(doc, a, y, techRegex);
        }
      } else if (proj.description) {
        y = checkPage(doc, y);
        y = drawBullet(doc, proj.description, y, techRegex);
      }

      if (i < projects.length - 1) y += 3;
    }
  }

  // === Technical Skills ===
  const skills = parsedData.skills || {};
  const hasSkills = Object.values(skills).some(v =>
    Array.isArray(v) ? v.length > 0 : Boolean(v)
  );
  if (hasSkills) {
    y = checkPage(doc, y, 40);
    y = drawSectionHeader(doc, skillsHeading(skills).toUpperCase(), y);
    for (const [category, items] of orderedSkillEntries(skills)) {
      if (!items || (Array.isArray(items) && items.length === 0)) continue;
      const displayItems = Array.isArray(items) ? items.join(', ') : items;
      if (!displayItems) continue;

      y = checkPage(doc, y);
      const label = EXTRA_KEYS.includes(category)
        ? skillLabel(category)
        : category.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      doc.text(`${label}: `, MARGIN_LEFT + CONTENT_INDENT, y);
      const labelWidth = doc.getTextWidth(`${label}: `);

      doc.setFont('times', 'normal');
      const valueLines = wrapText(doc, displayItems, USABLE_W - CONTENT_INDENT - labelWidth);
      for (let j = 0; j < valueLines.length; j++) {
        if (j === 0) {
          doc.text(valueLines[j], MARGIN_LEFT + CONTENT_INDENT + labelWidth, y);
        } else {
          y += 13;
          doc.text(valueLines[j], MARGIN_LEFT + CONTENT_INDENT + labelWidth, y);
        }
      }
      y += 15;
    }
  }

  // Download
  const filename = `${title || 'resume'}.pdf`.replace(/[^a-zA-Z0-9._-]/g, '_');
  doc.save(filename);
}
