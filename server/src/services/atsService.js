export const ATS_ASSESSMENT_DISCLAIMER =
  'Application-generated resume quality assessment based on transparent formatting, readability, and structure rules. This score does not predict actual employer ATS outcomes.';

const ACTION_VERBS = [
  'accelerated',
  'architected',
  'automated',
  'built',
  'created',
  'delivered',
  'designed',
  'developed',
  'drove',
  'engineered',
  'established',
  'executed',
  'improved',
  'implemented',
  'increased',
  'launched',
  'led',
  'managed',
  'migrated',
  'optimized',
  'reduced',
  'resolved',
  'scaled',
  'spearheaded',
  'streamlined',
];

/**
 * Evaluate a resume using transparent, deterministic formatting and content-structure rules.
 */
export function evaluateResumeAtsRules(rawText = '', parsedData = {}) {
  const text = rawText.trim();
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const checks = [];

  // 1. Contact Information (15 pts)
  const hasEmail = Boolean(parsedData.email || /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text));
  const hasPhone = Boolean(parsedData.phone || /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/.test(text));
  const hasLink = /linkedin\.com|github\.com|https?:\/\//i.test(text);
  let contactScore = 0;
  if (hasEmail) contactScore += 6;
  if (hasPhone) contactScore += 6;
  if (hasLink) contactScore += 3;

  checks.push({
    key: 'contact_info',
    label: 'Contact Information',
    category: 'Contact',
    status: contactScore >= 12 ? 'pass' : contactScore >= 6 ? 'warning' : 'fail',
    score: contactScore,
    maxScore: 15,
    detail:
      contactScore >= 12
        ? 'Email and phone contact details are clearly detectable.'
        : 'Missing one or more key contact details (email, phone, or profile link).',
  });

  // 2. Standard Section Headings (15 pts)
  const headingMatches = {
    summary: /\b(summary|profile|objective|about)\b/i.test(text),
    experience: /\b(experience|employment|work history)\b/i.test(text),
    education: /\b(education|academic)\b/i.test(text),
    skills: /\b(skills|competencies|technologies|tech stack)\b/i.test(text),
  };
  const foundHeadingsCount = Object.values(headingMatches).filter(Boolean).length;
  const headingsScore = Math.round((foundHeadingsCount / 4) * 15);

  checks.push({
    key: 'section_headings',
    label: 'Standard Section Headings',
    category: 'Headings',
    status: foundHeadingsCount >= 3 ? 'pass' : foundHeadingsCount >= 2 ? 'warning' : 'fail',
    score: headingsScore,
    maxScore: 15,
    detail: `Detected ${foundHeadingsCount} of 4 standard section headings (Summary, Experience, Education, Skills).`,
  });

  // 3. Document Readability & Length (15 pts)
  const weirdSymbolRatio =
    text.length > 0 ? (text.match(/[^\w\s.,;:'"()\-–—/+&%$#@!?*•▪◦\n]/g) || []).length / text.length : 1;
  let readabilityScore = 0;
  let readabilityDetail = '';

  if (wordCount >= 250 && wordCount <= 1100 && weirdSymbolRatio < 0.02) {
    readabilityScore = 15;
    readabilityDetail = `Clean text density (${wordCount} words) with minimal non-standard glyphs.`;
  } else if (wordCount >= 120 && wordCount <= 1500 && weirdSymbolRatio < 0.05) {
    readabilityScore = 10;
    readabilityDetail = `Readable length (${wordCount} words); ideal target range is 250–1,100 words.`;
  } else {
    readabilityScore = 4;
    readabilityDetail =
      wordCount < 120
        ? `Document text is very brief (${wordCount} words), which may omit key context.`
        : `Document length (${wordCount} words) or formatting characters may reduce scanability.`;
  }

  checks.push({
    key: 'readability',
    label: 'Document Readability & Length',
    category: 'Readability',
    status: readabilityScore >= 13 ? 'pass' : readabilityScore >= 9 ? 'warning' : 'fail',
    score: readabilityScore,
    maxScore: 15,
    detail: readabilityDetail,
  });

  // 4. Relevant Sections Completeness (15 pts)
  const hasSummary = Boolean(parsedData.summary && parsedData.summary.length > 20);
  const hasExperienceOrProjects =
    (parsedData.experience?.length || 0) > 0 || (parsedData.projects?.length || 0) > 0;
  const hasEducation = (parsedData.education?.length || 0) > 0;
  const hasSkills = (parsedData.skills?.length || 0) > 0;
  const completeCount = [hasSummary, hasExperienceOrProjects, hasEducation, hasSkills].filter(Boolean).length;
  const completenessScore = Math.round((completeCount / 4) * 15);

  checks.push({
    key: 'relevant_sections',
    label: 'Relevant Sections Completeness',
    category: 'Structure',
    status: completeCount >= 3 ? 'pass' : completeCount >= 2 ? 'warning' : 'fail',
    score: completenessScore,
    maxScore: 15,
    detail: `${completeCount} of 4 core content sections (Summary, Experience/Projects, Education, Skills) contained extractable content.`,
  });

  // 5. Bullet-Point Structure & Impact (15 pts)
  const bulletLines = lines.filter((line) => /^[•\-*▪◦]\s+/.test(line));
  const actionVerbMatches = lines.filter((line) => {
    const clean = line.replace(/^[•\-*▪◦]\s+/, '').toLowerCase();
    const firstWord = clean.split(/\s+/)[0]?.replace(/[^a-z]/g, '');
    return ACTION_VERBS.includes(firstWord);
  }).length;
  const quantifiedMatches = (text.match(/\b\d+(?:\.\d+)?%|\$\d+|\b\d+\+?\s*(?:users|customers|clients|projects|engineers|teams|hours|days|months|ms|x)\b/gi) || []).length;

  let bulletScore = 0;
  if (bulletLines.length >= 4) bulletScore += 6;
  else if (bulletLines.length >= 1) bulletScore += 3;
  if (actionVerbMatches >= 3) bulletScore += 5;
  else if (actionVerbMatches >= 1) bulletScore += 2;
  if (quantifiedMatches >= 2) bulletScore += 4;
  else if (quantifiedMatches >= 1) bulletScore += 2;

  checks.push({
    key: 'bullet_structure',
    label: 'Bullet-Point Structure & Measurable Impact',
    category: 'Bullets',
    status: bulletScore >= 11 ? 'pass' : bulletScore >= 6 ? 'warning' : 'fail',
    score: bulletScore,
    maxScore: 15,
    detail: `Found ${bulletLines.length} bullet lines, ${actionVerbMatches} action-verb starters, and ${quantifiedMatches} quantified metrics.`,
  });

  // 6. Keyword Usage & Skill Coverage (15 pts)
  const totalSkills = (parsedData.skills?.length || 0);
  let keywordScore = 4;
  if (totalSkills >= 8) keywordScore = 15;
  else if (totalSkills >= 4) keywordScore = 11;
  else if (totalSkills >= 1) keywordScore = 7;

  checks.push({
    key: 'keyword_usage',
    label: 'Keyword & Skill Density',
    category: 'Keywords',
    status: keywordScore >= 12 ? 'pass' : keywordScore >= 8 ? 'warning' : 'fail',
    score: keywordScore,
    maxScore: 15,
    detail:
      totalSkills > 0
        ? `Extracted ${totalSkills} distinct skill keywords from your skills section.`
        : 'No dedicated skills list was extracted; adding a clear Skills section improves keyword indexing.',
  });

  // 7. Consistency (10 pts)
  const monthYearDates = (text.match(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}\b/gi) || []).length;
  const numericDates = (text.match(/\b\d{1,2}\/\d{4}\b/g) || []).length;
  const mixedDateFormats = monthYearDates > 0 && numericDates > 0;
  let consistencyScore = 10;
  let consistencyDetail = 'Date formatting and line layout appear consistent.';

  if (mixedDateFormats) {
    consistencyScore = 6;
    consistencyDetail = 'Mixed date formats detected (e.g., "Jan 2023" and "01/2023"). Standardize to a single format.';
  } else if (monthYearDates === 0 && numericDates === 0 && !/\b(?:19|20)\d{2}\b/.test(text)) {
    consistencyScore = 5;
    consistencyDetail = 'No clear employment or graduation dates detected.';
  }

  checks.push({
    key: 'consistency',
    label: 'Date & Formatting Consistency',
    category: 'Consistency',
    status: consistencyScore >= 8 ? 'pass' : consistencyScore >= 6 ? 'warning' : 'fail',
    score: consistencyScore,
    maxScore: 10,
    detail: consistencyDetail,
  });

  const totalScore = Math.min(
    100,
    Math.max(
      0,
      checks.reduce((sum, item) => sum + item.score, 0)
    )
  );

  const passedChecks = checks.filter((c) => c.status === 'pass').map((c) => `${c.label}: ${c.detail}`);
  const issues = checks.filter((c) => c.status !== 'pass').map((c) => `${c.label}: ${c.detail}`);

  return {
    score: totalScore,
    disclaimer: ATS_ASSESSMENT_DISCLAIMER,
    checks,
    passedChecks,
    issues,
  };
}

