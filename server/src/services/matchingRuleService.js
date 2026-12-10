const SKILL_CATALOG = [
  { canonical: 'JavaScript', aliases: ['javascript', 'js', 'ecmascript', 'es6', 'es2020', 'es2022'] },
  { canonical: 'TypeScript', aliases: ['typescript', 'ts'] },
  { canonical: 'React', aliases: ['react', 'react.js', 'reactjs'] },
  { canonical: 'Next.js', aliases: ['next.js', 'nextjs'] },
  { canonical: 'Vue.js', aliases: ['vue', 'vue.js', 'vuejs'] },
  { canonical: 'Angular', aliases: ['angular', 'angularjs'] },
  { canonical: 'Node.js', aliases: ['node.js', 'nodejs', 'node'] },
  { canonical: 'Express.js', aliases: ['express', 'express.js', 'expressjs'] },
  { canonical: 'Python', aliases: ['python', 'py'] },
  { canonical: 'Django', aliases: ['django'] },
  { canonical: 'FastAPI', aliases: ['fastapi'] },
  { canonical: 'Flask', aliases: ['flask'] },
  { canonical: 'Java', aliases: ['java'] },
  { canonical: 'Spring Boot', aliases: ['spring boot', 'springboot', 'spring framework'] },
  { canonical: 'C#', aliases: ['c#', 'csharp', '.net', 'dotnet', 'asp.net'] },
  { canonical: 'Go', aliases: ['golang', 'go language'] },
  { canonical: 'Rust', aliases: ['rust'] },
  { canonical: 'HTML5', aliases: ['html', 'html5', 'semantic html'] },
  { canonical: 'CSS3', aliases: ['css', 'css3', 'scss', 'sass', 'less'] },
  { canonical: 'Tailwind CSS', aliases: ['tailwind', 'tailwind css', 'tailwindcss'] },
  { canonical: 'REST APIs', aliases: ['rest', 'rest api', 'rest apis', 'restful', 'restful api', 'restful apis', 'restful services', 'http apis'] },
  { canonical: 'GraphQL', aliases: ['graphql', 'apollo'] },
  { canonical: 'MongoDB', aliases: ['mongodb', 'mongo', 'mongoose'] },
  { canonical: 'PostgreSQL', aliases: ['postgresql', 'postgres', 'psql'] },
  { canonical: 'MySQL', aliases: ['mysql'] },
  { canonical: 'SQL', aliases: ['sql', 'structured query language', 'relational databases', 'rdbms', 'postgresql', 'postgres', 'psql', 'mysql', 'sqlite', 't-sql', 'pl/sql'] },
  { canonical: 'Redis', aliases: ['redis', 'in-memory caching'] },
  { canonical: 'Docker', aliases: ['docker', 'containerization', 'containers'] },
  { canonical: 'Kubernetes', aliases: ['kubernetes', 'k8s', 'container orchestration'] },
  { canonical: 'AWS', aliases: ['aws', 'amazon web services', 'ec2', 's3', 'aws lambda'] },
  { canonical: 'Azure', aliases: ['azure', 'microsoft azure'] },
  { canonical: 'GCP', aliases: ['gcp', 'google cloud', 'google cloud platform'] },
  { canonical: 'CI/CD', aliases: ['ci/cd', 'cicd', 'continuous integration', 'continuous deployment', 'github actions', 'jenkins', 'gitlab ci'] },
  { canonical: 'Git', aliases: ['git', 'github', 'gitlab', 'version control'] },
  { canonical: 'Linux', aliases: ['linux', 'unix', 'bash', 'shell scripting'] },
  { canonical: 'Automated Testing', aliases: ['unit testing', 'integration testing', 'automated testing', 'test automation', 'jest', 'vitest', 'mocha', 'supertest', 'cypress', 'playwright', 'pytest'] },
  { canonical: 'Microservices', aliases: ['microservices', 'distributed systems', 'service-oriented architecture'] },
  { canonical: 'Machine Learning', aliases: ['machine learning', 'ml', 'scikit-learn', 'tensorflow', 'pytorch'] },
  { canonical: 'Data Analysis', aliases: ['data analysis', 'data analytics', 'pandas', 'numpy', 'excel'] },
  { canonical: 'UI/UX Design', aliases: ['ui/ux', 'user interface', 'user experience', 'responsive design', 'figma'] },
  { canonical: 'Security & Authentication', aliases: ['jwt', 'oauth', 'oauth2', 'rbac', 'authentication', 'authorization', 'web security'] },
  { canonical: 'Agile / Scrum', aliases: ['agile', 'scrum', 'kanban', 'sprint planning'] },
  { canonical: 'Communication', aliases: ['communication', 'stakeholder communication', 'cross-functional collaboration', 'written communication'] },
  { canonical: 'Leadership', aliases: ['leadership', 'mentorship', 'mentoring', 'team lead', 'technical leadership'] },
  { canonical: 'Problem Solving', aliases: ['problem solving', 'problem-solving', 'analytical thinking', 'troubleshooting'] },
];

const STOP_WORDS = new Set([
  'with', 'that', 'this', 'from', 'have', 'will', 'your', 'about', 'their', 'which', 'other',
  'more', 'than', 'into', 'such', 'also', 'work', 'working', 'experience', 'years', 'year',
  'team', 'teams', 'role', 'strong', 'ability', 'skills', 'required', 'preferred', 'including',
  'using', 'build', 'building', 'develop', 'developing', 'design', 'designing', 'software',
  'engineer', 'engineering', 'developer', 'company', 'candidate', 'must', 'should', 'nice',
  'plus', 'responsibilities', 'requirements', 'qualifications', 'bachelor', 'degree', 'related',
]);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildAliasRegex(alias) {
  const escaped = escapeRegex(alias);
  // Use custom token boundaries so symbols like C#, .NET, CI/CD, Node.js match reliably
  return new RegExp(`(^|[^a-zA-Z0-9+#.])${escaped}($|[^a-zA-Z0-9+#.])`, 'i');
}

/**
 * Extract canonical skill names found in a block of text (plus optional skill array).
 */
export function extractCanonicalSkills(text = '', extraSkills = []) {
  const combinedText = `${text}\n${extraSkills.join(', ')}`;
  const matched = [];
  const seen = new Set();

  for (const entry of SKILL_CATALOG) {
    const found = entry.aliases.some((alias) => buildAliasRegex(alias).test(combinedText));
    if (found && !seen.has(entry.canonical)) {
      seen.add(entry.canonical);
      matched.push(entry.canonical);
    }
  }

  return matched;
}

/**
 * Split a job description into required vs preferred skill requirements.
 */
export function extractJobSkills(jobText = '') {
  const lines = jobText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const requiredChunks = [];
  const preferredChunks = [];
  let inPreferredSection = false;

  for (const line of lines) {
    if (/^(preferred|nice to have|bonus|plus|good to have|desired)\b/i.test(line)) {
      inPreferredSection = true;
      preferredChunks.push(line);
      continue;
    }
    if (/^(requirements|required|qualifications|what you bring|must have|responsibilities)\b/i.test(line)) {
      inPreferredSection = false;
      requiredChunks.push(line);
      continue;
    }

    if (inPreferredSection || /\b(nice to have|preferred|bonus|a plus)\b/i.test(line)) {
      preferredChunks.push(line);
    } else {
      requiredChunks.push(line);
    }
  }

  const requiredSkills = extractCanonicalSkills(requiredChunks.join('\n'));
  const preferredRaw = extractCanonicalSkills(preferredChunks.join('\n'));
  const requiredSet = new Set(requiredSkills);
  const preferredSkills = preferredRaw.filter((s) => !requiredSet.has(s));

  return {
    requiredSkills,
    preferredSkills,
  };
}

/**
 * Extract general domain keywords from text for fallback lexical coverage.
 */
function extractDomainKeywords(text = '') {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9+.#/\-\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));

  const counts = new Map();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) || 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25)
    .map(([word]) => word);
}

/**
 * Run deterministic rule-based resume-to-job matching with terminology alias handling.
 */
export function runRuleBasedMatch(resume, jobDescriptionText) {
  const candidateText = resume?.rawText || '';
  const candidateExtraSkills = [
    ...(resume?.parsedData?.skills || []),
    ...(resume?.parsedData?.technicalSkills || []),
    ...(resume?.parsedData?.softSkills || []),
  ];

  const candidateSkills = extractCanonicalSkills(candidateText, candidateExtraSkills);
  const candidateSkillSet = new Set(candidateSkills.map((s) => s.toLowerCase()));

  const { requiredSkills, preferredSkills } = extractJobSkills(jobDescriptionText);
  const allJobSkills = [...requiredSkills, ...preferredSkills];

  const matchingSkills = [];
  const missingRequiredSkills = [];
  const missingPreferredSkills = [];

  for (const skill of requiredSkills) {
    if (candidateSkillSet.has(skill.toLowerCase())) {
      matchingSkills.push(skill);
    } else {
      missingRequiredSkills.push(skill);
    }
  }

  for (const skill of preferredSkills) {
    if (candidateSkillSet.has(skill.toLowerCase())) {
      matchingSkills.push(skill);
    } else {
      missingPreferredSkills.push(skill);
    }
  }

  // Fallback general keyword coverage
  const jdKeywords = extractDomainKeywords(jobDescriptionText);
  const lowerCandidateText = `${candidateText} ${candidateExtraSkills.join(' ')}`.toLowerCase();
  const matchedDomainKeywords = jdKeywords.filter((kw) => lowerCandidateText.includes(kw));
  const missingDomainKeywords = jdKeywords.filter((kw) => !lowerCandidateText.includes(kw));

  const totalRequired = requiredSkills.length;
  const matchedRequiredCount = requiredSkills.filter((s) =>
    candidateSkillSet.has(s.toLowerCase())
  ).length;

  const skillCoveragePct =
    totalRequired > 0
      ? Math.round((matchedRequiredCount / totalRequired) * 100)
      : allJobSkills.length > 0
      ? Math.round((matchingSkills.length / allJobSkills.length) * 100)
      : jdKeywords.length > 0
      ? Math.round((matchedDomainKeywords.length / jdKeywords.length) * 100)
      : 0;

  const domainCoveragePct =
    jdKeywords.length > 0 ? Math.round((matchedDomainKeywords.length / jdKeywords.length) * 100) : 0;

  const ruleScore =
    allJobSkills.length > 0
      ? Math.round(skillCoveragePct * 0.75 + domainCoveragePct * 0.25)
      : domainCoveragePct;

  return {
    candidateSkills,
    requiredSkills,
    preferredSkills,
    matchingSkills,
    missingRequiredSkills,
    missingPreferredSkills,
    missingSkills: [...missingRequiredSkills, ...missingPreferredSkills],
    matchedKeywords: matchingSkills.length > 0 ? matchingSkills : matchedDomainKeywords.slice(0, 12),
    missingKeywords:
      missingRequiredSkills.length > 0
        ? missingRequiredSkills
        : missingDomainKeywords.slice(0, 12),
    keywordCoverage: {
      totalRequired: totalRequired || jdKeywords.length,
      matchedCount: totalRequired ? matchedRequiredCount : matchedDomainKeywords.length,
      percentage: skillCoveragePct,
    },
    ruleScore: Math.max(0, Math.min(100, ruleScore)),
  };
}
