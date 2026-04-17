import { useMemo, useState } from "react";

const defaultForm = {
  fullName: "Aarav Mehta",
  email: "aarav.mehta@email.com",
  phone: "+91 98765 43210",
  location: "Bengaluru, India",
  education:
    "B.Tech in Computer Science, PES University (2021-2025), CGPA: 8.8/10",
  experience:
    "Software Engineering Intern at NovaStack (May 2025-Present) - Built internal dashboards, automated candidate screening workflows, collaborated with product and design teams.",
  skills:
    "React, JavaScript, TypeScript, Node.js, Tailwind CSS, REST APIs, Prompt Engineering, Data Analysis",
  projects:
    "1. SmartHire Copilot - AI assistant for interview preparation.\n2. InsightBoard - Analytics dashboard for recruiter funnels.\n3. TaskFlow - Team productivity tracker with role-based access.",
  achievements:
    "Reduced recruiter screening time by 32%, improved dashboard adoption to 1,200 monthly active users, mentored 4 junior contributors.",
  targetRole: "Frontend Engineer",
  jobDescription:
    "Looking for a Frontend Engineer who can build responsive React applications, collaborate with design, improve performance, write reusable components, and work with product analytics.",
};

const roleFocusMap = {
  "Frontend Engineer": [
    "responsive UI architecture",
    "component reusability",
    "performance optimization",
    "product collaboration",
  ],
  "Product Designer": [
    "user research",
    "design systems",
    "interaction thinking",
    "cross-functional storytelling",
  ],
  "Data Analyst": [
    "SQL fluency",
    "insight generation",
    "dashboard communication",
    "business impact",
  ],
  "Software Engineer": [
    "system thinking",
    "clean code",
    "API collaboration",
    "problem solving",
  ],
};

const resumeSections = [
  { id: "summary", label: "Professional Summary" },
  { id: "experience", label: "Experience Highlights" },
  { id: "projects", label: "Selected Projects" },
  { id: "skills", label: "Keyword-Optimized Skills" },
];

function App() {
  const [form, setForm] = useState(defaultForm);
  const [mode, setMode] = useState("ATS-Friendly");
  const [apiResult, setApiResult] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [requestError, setRequestError] = useState("");

  const localPreview = useMemo(() => {
    const focusAreas =
      roleFocusMap[form.targetRole] ?? roleFocusMap["Software Engineer"];
    const skills = splitEntries(form.skills);
    const projects = splitEntries(form.projects);
    const achievements = splitEntries(form.achievements);

    return {
      summary: `${form.fullName} is a ${form.targetRole.toLowerCase()} candidate with hands-on experience in ${focusAreas
        .slice(0, 2)
        .join(" and ")}. Brings a track record of translating product goals into polished user experiences, using ${skills
        .slice(0, 4)
        .join(", ")} to build measurable outcomes aligned to hiring priorities.`,
      bullets: [
        `Aligned resume emphasis to ${focusAreas.join(", ")} for stronger ATS relevance.`,
        `Reframed experience around impact, ownership, and delivery speed using details from ${form.experience}.`,
        `Surfaced quantified wins such as ${achievements
          .slice(0, 2)
          .join(" and ")} to improve recruiter readability.`,
      ],
      projects: projects.map((project, index) => ({
        title: project.replace(/^\d+\.\s*/, ""),
        detail: `Tailored for ${form.targetRole} hiring by emphasizing ${focusAreas[index % focusAreas.length]}.`,
      })),
      skills: prioritizeKeywords(skills, form.jobDescription),
      matchingScore: calculateMatchScore(skills, form.jobDescription),
      focusAreas,
      education: form.education,
    };
  }, [form]);

  const localSuggestions = useMemo(() => {
    const missingKeywords = extractMissingKeywords(
      form.jobDescription,
      form.skills,
    );

    return [
      {
        title: "Action Verb Upgrade",
        text: "Replace weaker openings like 'worked on' with stronger verbs such as 'built', 'launched', 'optimized', and 'streamlined'.",
      },
      {
        title: "Quantify Achievements",
        text: "Anchor every major experience bullet with a number, timeline, scale, or efficiency gain to improve credibility and ATS relevance.",
      },
      {
        title: "Keyword Optimization",
        text:
          missingKeywords.length > 0
            ? `Consider weaving these role-specific keywords into your resume: ${missingKeywords.join(", ")}.`
            : "Your current skills already align well with the target description. Mirror a few more exact job-description phrases in project bullets for even better ranking.",
      },
      {
        title: "Recruiter Readability",
        text: "Keep the final resume to one page for early-career roles, and lead with the most recent, high-impact work rather than listing every responsibility.",
      },
    ];
  }, [form.jobDescription, form.skills]);

  const generatedResume = apiResult?.resume
    ? {
        summary: apiResult.resume.summary,
        bullets: apiResult.resume.experienceBullets ?? [],
        projects: (apiResult.resume.projectBullets ?? []).map((project) => ({
          title: project.split(" - ")[0] || project,
          detail: project,
        })),
        skills: apiResult.resume.skills ?? [],
        matchingScore: localPreview.matchingScore,
        focusAreas: localPreview.focusAreas,
        education: apiResult.resume.education ?? form.education,
      }
    : localPreview;

  const suggestions = apiResult?.suggestions?.length
    ? apiResult.suggestions
    : localSuggestions;

  const inputGroups = [
    {
      title: "Identity",
      description: "Quick personal details for the resume header.",
      fields: [
        { key: "fullName", label: "Full Name", type: "input" },
        { key: "email", label: "Email", type: "input" },
        { key: "phone", label: "Phone", type: "input" },
        { key: "location", label: "Location", type: "input" },
        { key: "targetRole", label: "Target Job Role", type: "input" },
      ],
    },
    {
      title: "Profile Core",
      description: "Main content the AI uses for tailoring.",
      fields: [
        { key: "education", label: "Education", type: "textarea", rows: 3 },
        { key: "experience", label: "Experience", type: "textarea", rows: 5 },
        { key: "skills", label: "Skills", type: "textarea", rows: 4 },
      ],
    },
    {
      title: "Proof of Work",
      description: "Projects, outcomes, and job context for stronger matching.",
      fields: [
        { key: "projects", label: "Projects", type: "textarea", rows: 5 },
        {
          key: "achievements",
          label: "Achievements",
          type: "textarea",
          rows: 4,
        },
        {
          key: "jobDescription",
          label: "Target Job Description",
          type: "textarea",
          rows: 6,
        },
      ],
    },
  ];

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleGenerateResume() {
    setIsGenerating(true);
    setRequestError("");

    try {
      const response = await fetch("/api/resume/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.detail || payload?.message || "Request failed");
      }

      setApiResult(payload);
    } catch (error) {
      setRequestError(
        error.message ||
          "Unable to generate the resume right now. Please check the backend.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="page-shell">
      <div className="ambient ambient-left" />
      <div className="ambient ambient-right" />

      <header className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Pure React UI</p>
          <h1>Horizontal resume-builder workspace, without a tall stack of boxes.</h1>
          <p className="hero-text">
            This layout keeps the interface wider and easier to scan: grouped
            input lanes on the left, live resume output on the right, and
            horizontally flowing suggestion cards below.
          </p>

          <div className="hero-chips">
            <span>No UI libraries</span>
            <span>Python backend</span>
            <span>Live AI generation</span>
          </div>
        </div>

        <div className="hero-card">
          <p className="card-label">AI Confidence Score</p>
          <div className="score-row">
            <strong>{generatedResume.matchingScore}%</strong>
            <span>role match</span>
          </div>
          <p className="card-note">
            Tuned for {form.targetRole} using keyword overlap, quantified impact,
            and recruiter readability.
          </p>

          <div className="mode-switch">
            {["ATS-Friendly", "Modern", "Executive"].map((item) => (
              <button
                key={item}
                type="button"
                className={item === mode ? "active" : ""}
                onClick={() => setMode(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="action-block">
            <button
              type="button"
              className="generate-button"
              onClick={handleGenerateResume}
              disabled={isGenerating}
            >
              {isGenerating ? "Generating..." : "Generate With AI"}
            </button>
            <p className="status-note">
              {requestError
                ? requestError
                : apiResult
                  ? "AI output loaded from the Python backend."
                  : "Currently showing local preview data until you generate."}
            </p>
          </div>
        </div>
      </header>

      <section className="stats-ribbon">
        <InfoChip label="Target role" value={form.targetRole} />
        <InfoChip
          label="Top strengths"
          value={generatedResume.focusAreas.slice(0, 2).join(" + ")}
        />
        <InfoChip
          label="Projects surfaced"
          value={String(generatedResume.projects.length)}
        />
        <InfoChip label="Resume style" value={mode} />
      </section>

      <main className="workspace-grid">
        <section className="panel builder-panel">
          <div className="panel-header">
            <div>
              <p className="panel-kicker">Candidate Input</p>
              <h2>Horizontal input lanes</h2>
            </div>
            <p className="panel-caption">
              Wider grouped sections reduce the tall dashboard feel.
            </p>
          </div>

          <div className="lane-stack">
            {inputGroups.map((group) => (
              <section key={group.title} className="input-lane">
                <div className="lane-header">
                  <div>
                    <h3>{group.title}</h3>
                    <p>{group.description}</p>
                  </div>
                </div>

                <div className="lane-fields">
                  {group.fields.map((field) =>
                    field.type === "input" ? (
                      <TextInput
                        key={field.key}
                        label={field.label}
                        value={form[field.key]}
                        onChange={(value) => updateField(field.key, value)}
                      />
                    ) : (
                      <TextArea
                        key={field.key}
                        label={field.label}
                        rows={field.rows}
                        value={form[field.key]}
                        onChange={(value) => updateField(field.key, value)}
                      />
                    ),
                  )}
                </div>
              </section>
            ))}
          </div>
        </section>

        <aside className="side-rail">
          <section className="panel preview-panel">
            <div className="panel-header">
              <div>
                <p className="panel-kicker">Generated Resume</p>
                <h2>{mode} Preview</h2>
              </div>
              <p className="panel-caption">
                Live output powered by the Python backend.
              </p>
            </div>

            <article className="resume-sheet">
              <div className="resume-top">
                <div>
                  <h3>{form.fullName}</h3>
                  <p>{form.targetRole}</p>
                </div>
                <div className="contact-block">
                  <span>{form.email}</span>
                  <span>{form.phone}</span>
                  <span>{form.location}</span>
                </div>
              </div>

              {resumeSections.map((section) => (
                <div key={section.id} className="resume-section">
                  <div className="section-rule">
                    <span>{section.label}</span>
                  </div>

                  {section.id === "summary" && <p>{generatedResume.summary}</p>}

                  {section.id === "experience" && (
                    <ul>
                      {generatedResume.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  )}

                  {section.id === "projects" && (
                    <div className="project-strip">
                      {generatedResume.projects.map((project) => (
                        <div key={project.title + project.detail} className="project-card">
                          <strong>{project.title}</strong>
                          <p>{project.detail}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {section.id === "skills" && (
                    <div className="skills-wrap">
                      {generatedResume.skills.map((skill) => (
                        <span key={skill}>{skill}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              <div className="resume-section">
                <div className="section-rule">
                  <span>Education</span>
                </div>
                <p>{generatedResume.education}</p>
              </div>
            </article>
          </section>

          <section className="panel insights-panel">
            <div className="panel-header">
              <div>
                <p className="panel-kicker">AI Suggestions</p>
                <h2>Horizontal suggestion rail</h2>
              </div>
              <p className="panel-caption">
                Advice cards now come directly from the backend response.
              </p>
            </div>

            <div className="suggestion-rail">
              {suggestions.map((suggestion) => (
                <div key={suggestion.title + suggestion.text} className="suggestion-card">
                  <p className="suggestion-title">{suggestion.title}</p>
                  <p>{suggestion.text}</p>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </main>
    </div>
  );
}

function InfoChip({ label, value }) {
  return (
    <div className="info-chip">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function TextInput({ label, value, onChange }) {
  return (
    <label className="field compact-field">
      <span>{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function TextArea({ label, value, rows, onChange }) {
  return (
    <label className="field">
      <span>{label}</span>
      <textarea
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function splitEntries(value) {
  return value
    .split(/\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function prioritizeKeywords(skills, description) {
  const descriptionWords = description.toLowerCase().split(/\W+/).filter(Boolean);
  const sorted = [...skills].sort((left, right) => {
    const leftScore = descriptionWords.includes(left.toLowerCase()) ? 1 : 0;
    const rightScore = descriptionWords.includes(right.toLowerCase()) ? 1 : 0;
    return rightScore - leftScore;
  });

  return sorted.slice(0, 12);
}

function extractMissingKeywords(description, skillsValue) {
  const desired = [
    "react",
    "responsive",
    "performance",
    "components",
    "analytics",
    "collaboration",
    "accessibility",
    "typescript",
    "testing",
  ];

  const descriptionWords = new Set(
    description.toLowerCase().split(/\W+/).filter(Boolean),
  );
  const skills = new Set(skillsValue.toLowerCase().split(/\W+/).filter(Boolean));

  return desired
    .filter((word) => descriptionWords.has(word) && !skills.has(word))
    .slice(0, 5);
}

function calculateMatchScore(skills, description) {
  const words = new Set(description.toLowerCase().split(/\W+/).filter(Boolean));
  const matched = skills.filter((skill) => words.has(skill.toLowerCase())).length;
  return Math.min(98, 62 + matched * 6);
}

export default App;
