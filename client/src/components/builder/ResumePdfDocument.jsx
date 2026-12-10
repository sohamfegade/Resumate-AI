import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';

const DEFAULT_ORDER = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
  'achievements',
];

const TEMPLATE_PALETTES = {
  modern: {
    primary: '#102A43',
    accent: '#1D4ED8',
    text: '#1E293B',
    muted: '#475569',
    border: '#CBD5E1',
    headerBg: '#F8FAFC',
  },
  minimal: {
    primary: '#0F172A',
    accent: '#0F172A',
    text: '#111827',
    muted: '#4B5563',
    border: '#9CA3AF',
    headerBg: '#FFFFFF',
  },
  student: {
    primary: '#1E3A5F',
    accent: '#2563EB',
    text: '#1E293B',
    muted: '#475569',
    border: '#BFDBFE',
    headerBg: '#FFFFFF',
  },
};

function createTemplateStyles(template = 'modern') {
  const palette = TEMPLATE_PALETTES[template] || TEMPLATE_PALETTES.modern;

  return StyleSheet.create({
    page: {
      fontFamily: 'Helvetica',
      fontSize: 10,
      lineHeight: 1.4,
      color: palette.text,
      paddingTop: 36,
      paddingBottom: 36,
      paddingHorizontal: 38,
      backgroundColor: '#FFFFFF',
    },
    header: {
      marginBottom: 14,
      paddingBottom: 10,
      borderBottomWidth: template === 'minimal' ? 1 : 1.5,
      borderBottomColor: palette.primary,
      ...(template === 'modern'
        ? {
            backgroundColor: palette.headerBg,
            padding: 12,
            borderLeftWidth: 3.5,
            borderLeftColor: palette.primary,
          }
        : {}),
    },
    name: {
      fontFamily: 'Helvetica-Bold',
      fontSize: template === 'minimal' ? 18 : 20,
      color: palette.primary,
      marginBottom: 3,
      ...(template === 'minimal' ? { textAlign: 'center' } : {}),
    },
    headline: {
      fontSize: 10.5,
      color: palette.accent,
      fontFamily: 'Helvetica-Bold',
      marginBottom: 4,
      ...(template === 'minimal' ? { textAlign: 'center' } : {}),
    },
    contactRow: {
      fontSize: 9,
      color: palette.muted,
      ...(template === 'minimal' ? { textAlign: 'center' } : {}),
    },
    section: {
      marginBottom: 12,
    },
    sectionHeading: {
      fontFamily: 'Helvetica-Bold',
      fontSize: 10.5,
      textTransform: 'uppercase',
      letterSpacing: 0.7,
      color: palette.primary,
      borderBottomWidth: 0.8,
      borderBottomColor: palette.border,
      paddingBottom: 2.5,
      marginBottom: 6,
    },
    paragraph: {
      fontSize: 9.8,
      color: palette.text,
      lineHeight: 1.45,
    },
    entryBlock: {
      marginBottom: 8,
    },
    entryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      gap: 8,
    },
    entryTitle: {
      fontFamily: 'Helvetica-Bold',
      fontSize: 10,
      color: palette.text,
      flexShrink: 1,
    },
    entrySubtitle: {
      fontFamily: 'Helvetica-Oblique',
      fontSize: 9.5,
      color: palette.muted,
      marginBottom: 2,
    },
    entryDates: {
      fontSize: 9,
      color: palette.muted,
      flexShrink: 0,
    },
    bulletRow: {
      flexDirection: 'row',
      marginTop: 2,
      paddingLeft: 4,
    },
    bulletMarker: {
      width: 10,
      fontSize: 9.5,
      color: palette.accent,
    },
    bulletText: {
      flex: 1,
      fontSize: 9.5,
      color: palette.text,
      lineHeight: 1.4,
    },
    skillsText: {
      fontSize: 9.6,
      color: palette.text,
      lineHeight: 1.5,
    },
  });
}

export function ResumePdfDocument({
  resumeData = {},
  template = 'modern',
  sectionOrder = DEFAULT_ORDER,
}) {
  const styles = createTemplateStyles(template);
  const order = Array.isArray(sectionOrder) && sectionOrder.length > 0 ? sectionOrder : DEFAULT_ORDER;

  const contactItems = [
    resumeData.email,
    resumeData.phone,
    resumeData.location,
    resumeData.linkedinUrl,
    resumeData.portfolioUrl,
  ].filter(Boolean);

  const skillsList = (resumeData.skills || []).filter(Boolean);

  const renderSection = (key) => {
    if (key === 'summary' && resumeData.summary?.trim()) {
      return (
        <View key={key} style={styles.section}>
          <Text style={styles.sectionHeading}>Professional Summary</Text>
          <Text style={styles.paragraph}>{resumeData.summary.trim()}</Text>
        </View>
      );
    }

    if (key === 'experience' && resumeData.experience?.length > 0) {
      return (
        <View key={key} style={styles.section}>
          <Text style={styles.sectionHeading}>Work Experience</Text>
          {resumeData.experience.map((exp, idx) => {
            const dateRange = [exp.startDate, exp.isCurrent ? 'Present' : exp.endDate]
              .filter(Boolean)
              .join(' – ');
            return (
              <View key={idx} style={styles.entryBlock} wrap={false}>
                <View style={styles.entryRow}>
                  <Text style={styles.entryTitle}>
                    {exp.title || 'Role Title'}
                    {exp.company ? ` — ${exp.company}` : ''}
                  </Text>
                  {dateRange ? <Text style={styles.entryDates}>{dateRange}</Text> : null}
                </View>
                {exp.location ? <Text style={styles.entrySubtitle}>{exp.location}</Text> : null}
                {(exp.bullets || []).map((bullet, bIdx) =>
                  bullet?.trim() ? (
                    <View key={bIdx} style={styles.bulletRow}>
                      <Text style={styles.bulletMarker}>•</Text>
                      <Text style={styles.bulletText}>{bullet.trim()}</Text>
                    </View>
                  ) : null
                )}
              </View>
            );
          })}
        </View>
      );
    }

    if (key === 'education' && resumeData.education?.length > 0) {
      return (
        <View key={key} style={styles.section}>
          <Text style={styles.sectionHeading}>Education</Text>
          {resumeData.education.map((edu, idx) => (
            <View key={idx} style={styles.entryBlock} wrap={false}>
              <View style={styles.entryRow}>
                <Text style={styles.entryTitle}>
                  {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(' in ') || 'Degree'}
                </Text>
                {edu.graduationYear ? (
                  <Text style={styles.entryDates}>{edu.graduationYear}</Text>
                ) : null}
              </View>
              <Text style={styles.entrySubtitle}>
                {[edu.institution, edu.gpa ? `GPA: ${edu.gpa}` : ''].filter(Boolean).join(' • ')}
              </Text>
            </View>
          ))}
        </View>
      );
    }

    if (key === 'skills' && skillsList.length > 0) {
      return (
        <View key={key} style={styles.section} wrap={false}>
          <Text style={styles.sectionHeading}>Skills</Text>
          <Text style={styles.skillsText}>{skillsList.join('  •  ')}</Text>
        </View>
      );
    }

    if (key === 'projects' && resumeData.projects?.length > 0) {
      return (
        <View key={key} style={styles.section}>
          <Text style={styles.sectionHeading}>Projects</Text>
          {resumeData.projects.map((proj, idx) => (
            <View key={idx} style={styles.entryBlock} wrap={false}>
              <View style={styles.entryRow}>
                <Text style={styles.entryTitle}>{proj.name || `Project ${idx + 1}`}</Text>
                {proj.technologies?.length > 0 ? (
                  <Text style={styles.entryDates}>{proj.technologies.join(', ')}</Text>
                ) : null}
              </View>
              {proj.description ? (
                <Text style={styles.paragraph}>{proj.description.trim()}</Text>
              ) : null}
            </View>
          ))}
        </View>
      );
    }

    if (key === 'certifications' && resumeData.certifications?.length > 0) {
      return (
        <View key={key} style={styles.section} wrap={false}>
          <Text style={styles.sectionHeading}>Certifications</Text>
          {resumeData.certifications.map((cert, idx) =>
            cert?.trim() ? (
              <View key={idx} style={styles.bulletRow}>
                <Text style={styles.bulletMarker}>•</Text>
                <Text style={styles.bulletText}>{cert.trim()}</Text>
              </View>
            ) : null
          )}
        </View>
      );
    }

    if (key === 'achievements' && resumeData.achievements?.length > 0) {
      return (
        <View key={key} style={styles.section} wrap={false}>
          <Text style={styles.sectionHeading}>Achievements</Text>
          {resumeData.achievements.map((ach, idx) =>
            ach?.trim() ? (
              <View key={idx} style={styles.bulletRow}>
                <Text style={styles.bulletMarker}>•</Text>
                <Text style={styles.bulletText}>{ach.trim()}</Text>
              </View>
            ) : null
          )}
        </View>
      );
    }

    return null;
  };

  return (
    <Document
      title={resumeData.name ? `${resumeData.name} - Resume` : 'ResuMate AI Resume'}
      author={resumeData.name || 'ResuMate AI User'}
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.name}>{resumeData.name || 'Your Name'}</Text>
          {resumeData.headline ? <Text style={styles.headline}>{resumeData.headline}</Text> : null}
          {contactItems.length > 0 ? (
            <Text style={styles.contactRow}>{contactItems.join('   |   ')}</Text>
          ) : null}
        </View>

        {order.map((sectionKey) => renderSection(sectionKey))}
      </Page>
    </Document>
  );
}
