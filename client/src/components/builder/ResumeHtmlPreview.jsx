const DEFAULT_ORDER = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
  'achievements',
];

export function ResumeHtmlPreview({
  resumeData = {},
  template = 'modern',
  sectionOrder = DEFAULT_ORDER,
}) {
  const order = Array.isArray(sectionOrder) && sectionOrder.length > 0 ? sectionOrder : DEFAULT_ORDER;

  const isModern = template === 'modern';
  const isMinimal = template === 'minimal';
  const isStudent = template === 'student';

  const contactItems = [
    resumeData.email,
    resumeData.phone,
    resumeData.location,
    resumeData.linkedinUrl,
    resumeData.portfolioUrl,
  ].filter(Boolean);

  const skillsList = (resumeData.skills || []).filter(Boolean);

  const headingClass = isMinimal
    ? 'text-[11px] font-bold uppercase tracking-wider text-slate-900 border-b border-slate-400 pb-1 mb-2'
    : isStudent
    ? 'text-[11px] font-bold uppercase tracking-wider text-navy-900 border-b border-blue-200 pb-1 mb-2'
    : 'text-[11px] font-bold uppercase tracking-wider text-navy-900 border-b border-slate-300 pb-1 mb-2';

  const renderSection = (key) => {
    if (key === 'summary' && resumeData.summary?.trim()) {
      return (
        <section key={key}>
          <h4 className={headingClass}>Professional Summary</h4>
          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
            {resumeData.summary.trim()}
          </p>
        </section>
      );
    }

    if (key === 'experience' && resumeData.experience?.length > 0) {
      return (
        <section key={key}>
          <h4 className={headingClass}>Work Experience</h4>
          <div className="space-y-3">
            {resumeData.experience.map((exp, idx) => {
              const dateRange = [exp.startDate, exp.isCurrent ? 'Present' : exp.endDate]
                .filter(Boolean)
                .join(' – ');
              return (
                <div key={idx}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">
                      {exp.title || 'Role Title'}
                      {exp.company ? ` — ${exp.company}` : ''}
                    </p>
                    {dateRange && <span className="text-[11px] text-slate-500">{dateRange}</span>}
                  </div>
                  {exp.location && <p className="text-[11px] italic text-slate-500">{exp.location}</p>}
                  {(exp.bullets || []).filter(Boolean).length > 0 && (
                    <ul className="mt-1 list-disc pl-4 space-y-0.5 text-xs text-slate-700">
                      {exp.bullets.filter(Boolean).map((bullet, bIdx) => (
                        <li key={bIdx}>{bullet}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    if (key === 'education' && resumeData.education?.length > 0) {
      return (
        <section key={key}>
          <h4 className={headingClass}>Education</h4>
          <div className="space-y-2">
            {resumeData.education.map((edu, idx) => (
              <div key={idx}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">
                    {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(' in ') || 'Degree'}
                  </p>
                  {edu.graduationYear && (
                    <span className="text-[11px] text-slate-500">{edu.graduationYear}</span>
                  )}
                </div>
                <p className="text-[11px] italic text-slate-600">
                  {[edu.institution, edu.gpa ? `GPA: ${edu.gpa}` : ''].filter(Boolean).join(' • ')}
                </p>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === 'skills' && skillsList.length > 0) {
      return (
        <section key={key}>
          <h4 className={headingClass}>Skills</h4>
          <p className="text-xs text-slate-700 leading-relaxed">{skillsList.join('  •  ')}</p>
        </section>
      );
    }

    if (key === 'projects' && resumeData.projects?.length > 0) {
      return (
        <section key={key}>
          <h4 className={headingClass}>Projects</h4>
          <div className="space-y-2.5">
            {resumeData.projects.map((proj, idx) => (
              <div key={idx}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">
                    {proj.name || `Project ${idx + 1}`}
                  </p>
                  {proj.technologies?.length > 0 && (
                    <span className="text-[11px] text-slate-500">
                      {proj.technologies.join(', ')}
                    </span>
                  )}
                </div>
                {proj.description && (
                  <p className="mt-0.5 text-xs text-slate-700 leading-relaxed">{proj.description}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === 'certifications' && resumeData.certifications?.length > 0) {
      return (
        <section key={key}>
          <h4 className={headingClass}>Certifications</h4>
          <ul className="list-disc pl-4 space-y-0.5 text-xs text-slate-700">
            {resumeData.certifications.filter(Boolean).map((cert, idx) => (
              <li key={idx}>{cert}</li>
            ))}
          </ul>
        </section>
      );
    }

    if (key === 'achievements' && resumeData.achievements?.length > 0) {
      return (
        <section key={key}>
          <h4 className={headingClass}>Achievements</h4>
          <ul className="list-disc pl-4 space-y-0.5 text-xs text-slate-700">
            {resumeData.achievements.filter(Boolean).map((ach, idx) => (
              <li key={idx}>{ach}</li>
            ))}
          </ul>
        </section>
      );
    }

    return null;
  };

  return (
    <div className="mx-auto w-full max-w-[794px] rounded-lg border border-slate-200 bg-white p-6 sm:p-9 shadow-sm space-y-4 min-h-[680px]">
      {/* Header */}
      <header
        className={
          isModern
            ? 'border-l-4 border-l-navy-900 border-b border-b-navy-900 bg-slate-50/80 p-4'
            : isMinimal
            ? 'border-b border-slate-900 pb-3 text-center'
            : 'border-b-2 border-navy-800 pb-3'
        }
      >
        <h3 className="text-xl font-bold text-navy-900 tracking-tight">
          {resumeData.name || 'Your Name'}
        </h3>
        {resumeData.headline && (
          <p className={`text-xs font-semibold mt-0.5 ${isMinimal ? 'text-slate-700' : 'text-blue-700'}`}>
            {resumeData.headline}
          </p>
        )}
        {contactItems.length > 0 && (
          <p
            className={`mt-1.5 text-[11px] text-slate-600 flex flex-wrap gap-x-2.5 gap-y-0.5 ${
              isMinimal ? 'justify-center' : ''
            }`}
          >
            {contactItems.map((item, idx) => (
              <span key={idx}>
                {idx > 0 && <span className="mr-2.5 text-slate-300">|</span>}
                {item}
              </span>
            ))}
          </p>
        )}
      </header>

      <div className="space-y-4">{order.map((sectionKey) => renderSection(sectionKey))}</div>
    </div>
  );
}
