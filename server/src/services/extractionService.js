import mammoth from 'mammoth';
import {
  FormatError,
  InvalidPDFException,
  PasswordException,
  PDFParse,
} from 'pdf-parse';
import { ApiError } from '../utils/ApiError.js';

const SECTION_HEADINGS = {
  summary: /^(professional\s+summary|executive\s+summary|summary|profile|objective|career\s+objective|about(\s+me)?)$/i,
  experience: /^(work\s+experience|professional\s+experience|experience|employment(\s+history)?|career\s+history|work\s+history)$/i,
  education: /^(education|academic\s+background|academics|educational\s+qualifications|qualifications)$/i,
  skills: /^(skills|technical\s+skills|core\s+competencies|competencies|technologies|tech\s+stack|tools\s*&\s*technologies)$/i,
  projects: /^(projects|key\s+projects|personal\s+projects|academic\s+projects|selected\s+projects)$/i,
  certifications: /^(certifications|licenses\s*&\s*certifications|certificates|licenses|credentials)$/i,
};

const SOFT_SKILL_PATTERNS = new Set([
  'communication',
  'leadership',
  'teamwork',
  'collaboration',
  'problem solving',
  'problem-solving',
  'critical thinking',
  'time management',
  'adaptability',
  'mentoring',
  'mentorship',
  'stakeholder management',
  'project management',
  'agile',
  'scrum',
  'conflict resolution',
  'public speaking',
  'presentation',
  'negotiation',
  'strategic thinking',
  'cross-functional collaboration',
  'attention to detail',
  'decision making',
  'creativity',
  'empathy',
  'coaching',
  'organization',
]);

/**
 * Normalize raw extracted text while preserving paragraph and line boundaries.
 */
function normalizeExtractedText(text = '') {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Extract plain text from a PDF or DOCX buffer without persisting files to disk.
 */
export async function extractTextFromFile(buffer, fileType) {
  if (!buffer || buffer.length === 0) {
    throw new ApiError(400, 'Cannot extract text from an empty file.');
  }

  if (fileType === 'pdf') {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      const rawText = normalizeExtractedText(result?.text || '');
      const pageCount = Number(result?.total || result?.pages?.length || 1);
      const meaningfulChars = rawText.replace(/[^a-zA-Z0-9]/g, '').length;

      if (meaningfulChars < 60) {
        throw new ApiError(
          422,
          'No selectable text could be extracted from this PDF. It appears to be a scanned or image-based document that requires Optical Character Recognition (OCR) before automated analysis can run. Please upload a text-selectable PDF or a DOCX resume.',
          { pageCount, extractedCharacters: meaningfulChars },
          'OCR_REQUIRED'
        );
      }

      return {
        rawText,
        extractionMeta: {
          method: 'pdf-parse',
          pageCount,
          characterCount: rawText.length,
          wordCount: rawText.split(/\s+/).filter(Boolean).length,
          warnings: [],
        },
      };
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      if (error instanceof PasswordException) {
        throw new ApiError(
          422,
          'This PDF is password-protected and cannot be read. Please upload an unlocked PDF or DOCX file.'
        );
      }
      if (error instanceof InvalidPDFException || error instanceof FormatError) {
        throw new ApiError(
          400,
          'The PDF file appears to be corrupted or malformed and could not be parsed.'
        );
      }
      throw new ApiError(422, `Failed to extract text from PDF: ${error.message}`);
    } finally {
      await parser.destroy().catch(() => {});
    }
  }

  if (fileType === 'docx') {
    try {
      const result = await mammoth.extractRawText({ buffer });
      const rawText = normalizeExtractedText(result?.value || '');
      const meaningfulChars = rawText.replace(/[^a-zA-Z0-9]/g, '').length;
      const warnings = (result?.messages || []).map((m) => m.message).filter(Boolean);

      if (meaningfulChars < 40) {
        throw new ApiError(
          422,
          'The DOCX file does not contain enough readable text to analyze. If the document only contains embedded images, please export a text-based DOCX or PDF.'
        );
      }

      return {
        rawText,
        extractionMeta: {
          method: 'mammoth',
          pageCount: 1,
          characterCount: rawText.length,
          wordCount: rawText.split(/\s+/).filter(Boolean).length,
          warnings,
        },
      };
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError(
        400,
        'Unable to read this DOCX file. Please verify it is a valid Microsoft Word (.docx) document.'
      );
    }
  }

  throw new ApiError(400, `Unsupported file type "${fileType}" for text extraction.`);
}

function detectSectionKey(line) {
  const cleaned = line
    .trim()
    .replace(/^[-•*#\d.)\s]+/, '')
    .replace(/[:|]+$/, '')
    .trim();

  if (!cleaned || cleaned.length > 50) return null;

  for (const [key, pattern] of Object.entries(SECTION_HEADINGS)) {
    if (pattern.test(cleaned)) {
      return key;
    }
  }
  return null;
}

function extractName(lines, email) {
  const emailLocal = email ? email.split('@')[0].toLowerCase() : '';
  for (const line of lines.slice(0, 8)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.includes('@') || /https?:\/\//i.test(trimmed) || /\d{3}[\s.-]?\d{3}[\s.-]?\d{4}/.test(trimmed)) {
      continue;
    }
    if (detectSectionKey(trimmed)) continue;
    if (trimmed.length >= 3 && trimmed.length <= 60) {
      const words = trimmed.split(/\s+/);
      if (words.length >= 1 && words.length <= 5 && /^[A-Za-z.'\-\s]+$/.test(trimmed)) {
        return trimmed;
      }
    }
  }
  if (emailLocal && /^[a-z._-]+$/.test(emailLocal)) {
    return '';
  }
  return '';
}

function parseSkillsLines(lines) {
  const tokens = lines
    .join('\n')
    .replace(/^[^:]{2,30}:\s*/gm, '')
    .split(/[,|•·;\n]+/)
    .map((item) => item.replace(/^[-*]\s*/, '').trim())
    .filter((item) => item.length >= 2 && item.length <= 45);

  const unique = [];
  const seen = new Set();
  for (const token of tokens) {
    const key = token.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(token);
    }
  }

  const technicalSkills = [];
  const softSkills = [];

  for (const skill of unique) {
    if (SOFT_SKILL_PATTERNS.has(skill.toLowerCase())) {
      softSkills.push(skill);
    } else {
      technicalSkills.push(skill);
    }
  }

  return {
    technicalSkills: technicalSkills.slice(0, 60),
    softSkills: softSkills.slice(0, 30),
    skills: unique.slice(0, 80),
  };
}

function parseExperienceLines(lines) {
  const items = [];
  let current = null;
  const dateRangeRegex =
    /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|(?:19|20)\d{2})\s*(?:[-–—]|to)\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|(?:19|20)\d{2}|Present|Current)\b/i;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const isBullet = /^[•\-*▪◦]\s+/.test(line);
    const cleanedBullet = line.replace(/^[•\-*▪◦]\s+/, '').trim();

    if (isBullet) {
      if (!current) {
        current = { title: '', company: '', startDate: '', endDate: '', bullets: [] };
      }
      current.bullets.push(cleanedBullet);
      continue;
    }

    const dateMatch = line.match(dateRangeRegex);
    if (dateMatch || (!current && line.length < 110)) {
      if (current && (current.title || current.company || current.bullets.length > 0)) {
        items.push(current);
      }
      const headerText = dateMatch ? line.replace(dateMatch[0], '').replace(/[|,]+$/, '').trim() : line;
      const parts = headerText.split(/\s+[|@—–-]\s+|\s+at\s+/i).map((p) => p.trim()).filter(Boolean);

      current = {
        title: parts[0] || headerText,
        company: parts[1] || '',
        startDate: dateMatch?.[1] || '',
        endDate: dateMatch?.[2] || '',
        isCurrent: /present|current/i.test(dateMatch?.[2] || ''),
        bullets: [],
      };
    } else if (current) {
      current.bullets.push(line);
    }
  }

  if (current && (current.title || current.company || current.bullets.length > 0)) {
    items.push(current);
  }

  return items.slice(0, 15);
}

function parseEducationLines(lines) {
  const items = [];
  const degreePattern = /\b(B\.?S\.?|B\.?A\.?|B\.?Tech|B\.?E\.?|M\.?S\.?|M\.?A\.?|M\.?Tech|MBA|Ph\.?D|Bachelor|Master|Associate|Diploma)\b/i;
  const yearPattern = /\b(19|20)\d{2}\b/;

  for (const rawLine of lines) {
    const line = rawLine.trim().replace(/^[•\-*]\s+/, '');
    if (!line) continue;

    const yearMatch = line.match(yearPattern);
    const hasDegree = degreePattern.test(line);

    if (hasDegree || /university|college|institute|school|academy/i.test(line)) {
      items.push({
        institution: /university|college|institute|school|academy/i.test(line) ? line : '',
        degree: hasDegree ? line : '',
        graduationYear: yearMatch?.[0] || '',
      });
    } else if (items.length > 0 && !items[items.length - 1].degree) {
      items[items.length - 1].degree = line;
    }
  }

  return items.slice(0, 8);
}

function parseProjectLines(lines) {
  const items = [];
  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const isBullet = /^[•\-*▪◦]\s+/.test(line);
    const clean = line.replace(/^[•\-*▪◦]\s+/, '').trim();

    if (!isBullet && line.length <= 90 && (!current || current.description)) {
      if (current) items.push(current);
      const [namePart, ...rest] = clean.split(/\s*[|:]\s*/);
      current = {
        name: namePart.trim(),
        description: rest.join(': ').trim(),
        technologies: [],
      };
    } else if (current) {
      current.description = current.description ? `${current.description} ${clean}` : clean;
    } else {
      current = { name: clean.slice(0, 70), description: clean, technologies: [] };
    }
  }

  if (current) items.push(current);
  return items.slice(0, 12);
}

/**
 * Parse extracted resume text into structured sections without inventing unstated data.
 */
export function parseResumeSections(rawText) {
  const lines = rawText.split('\n').map((l) => l.trim());
  const emailMatch = rawText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = rawText.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/);

  const email = emailMatch ? emailMatch[0] : '';
  const phone = phoneMatch ? phoneMatch[0].trim() : '';
  const name = extractName(lines, email);

  const sections = {
    summary: [],
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
  };

  let activeSection = null;
  for (const line of lines) {
    if (!line) continue;
    const detected = detectSectionKey(line);
    if (detected) {
      activeSection = detected;
      continue;
    }
    if (activeSection && sections[activeSection]) {
      sections[activeSection].push(line);
    }
  }

  const parsedSkills = parseSkillsLines(sections.skills);
  const certifications = sections.certifications
    .map((line) => line.replace(/^[•\-*▪◦]\s+/, '').trim())
    .filter(Boolean)
    .slice(0, 20);

  return {
    name,
    email,
    phone,
    summary: sections.summary.join(' ').trim(),
    experience: parseExperienceLines(sections.experience),
    education: parseEducationLines(sections.education),
    technicalSkills: parsedSkills.technicalSkills,
    softSkills: parsedSkills.softSkills,
    skills: parsedSkills.skills,
    projects: parseProjectLines(sections.projects),
    certifications,
  };
}

