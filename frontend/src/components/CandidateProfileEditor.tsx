import { useState } from "react";
import {
  Award,
  Briefcase,
  Camera,
  FileText,
  FolderGit2,
  GraduationCap,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  CertificationEntry,
  EducationEntry,
  ExperienceEntry,
  ProjectEntry,
} from "../types";

export interface ProfileDraft {
  headline: string;
  targetRole: string;
  targetCompany: string;
  experienceYears: number;
  preferredLanguage: string;
  bio: string;
  phone: string;
  location: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  careerGoal: string;
  skills: string[];
  education: EducationEntry[];
  experience: ExperienceEntry[];
  projects: ProjectEntry[];
  certifications: CertificationEntry[];
  achievements: string[];
  languagesSpoken: string[];
  workPreference: string;
  relocationOpen: string;
}

export const EMPTY_PROFILE_DRAFT: ProfileDraft = {
  headline: "",
  targetRole: "",
  targetCompany: "",
  experienceYears: 0,
  preferredLanguage: "English",
  bio: "",
  phone: "",
  location: "",
  linkedinUrl: "",
  githubUrl: "",
  portfolioUrl: "",
  careerGoal: "",
  skills: [],
  education: [{ degree: "", institution: "", field_of_study: "", year: "", grade: "" }],
  experience: [{ role: "", company: "", kind: "Internship", duration: "", highlights: "" }],
  projects: [{ name: "", tech_stack: "", description: "", link: "" }],
  certifications: [{ name: "", issuer: "", year: "", credential_id: "" }],
  achievements: [],
  languagesSpoken: ["English"],
  workPreference: "Hybrid / Remote",
  relocationOpen: "Yes",
};

export function toDossierPayload(draft: ProfileDraft) {
  return {
    phone: draft.phone || null,
    location: draft.location || null,
    linkedin_url: draft.linkedinUrl || null,
    github_url: draft.githubUrl || null,
    portfolio_url: draft.portfolioUrl || null,
    career_goal: draft.careerGoal || null,
    skills: draft.skills,
    education: draft.education.filter((e) => e.degree.trim() || e.institution.trim()),
    experience: draft.experience.filter((e) => e.role.trim() || e.company.trim()),
    projects: draft.projects.filter((p) => p.name.trim() || p.description.trim()),
    certifications: draft.certifications.filter((c) => c.name.trim()),
    achievements: draft.achievements.filter((a) => a.trim()),
    languages_spoken: draft.languagesSpoken.filter((l) => l.trim()),
    extras: {
      work_preference: draft.workPreference,
      relocation_open: draft.relocationOpen,
    },
  };
}

export function MediaUploadCard({
  photoPreviewUrl,
  onPhotoSelect,
  resumeFileName,
  onResumeSelect,
  resumeStatusText,
}: {
  photoPreviewUrl: string | null;
  onPhotoSelect: (file: File) => void;
  resumeFileName: string | null;
  onResumeSelect: (file: File) => void;
  resumeStatusText?: string;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {/* Photo Upload */}
      <label className="cursor-pointer rounded-xl border border-white/[0.12] bg-inset p-3.5 flex items-center gap-3 hover:border-amber-400/40 transition-colors">
        <div className="h-12 w-12 shrink-0 rounded-full overflow-hidden border border-white/[0.15] bg-black/40 flex items-center justify-center">
          {photoPreviewUrl ? (
            <img src={photoPreviewUrl} alt="Profile preview" className="h-full w-full object-cover" />
          ) : (
            <Camera className="h-5 w-5 accent-text" />
          )}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#FAF8F5]">
            {photoPreviewUrl ? "Change Profile Photo" : "Upload Profile Photo"}
          </p>
          <p className="text-[11px] text-slate-400 truncate">JPG, PNG, or WebP (max 3 MB)</p>
        </div>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onPhotoSelect(f);
          }}
        />
      </label>

      {/* Resume Upload */}
      <label className="cursor-pointer rounded-xl border border-white/[0.12] bg-inset p-3.5 flex items-center gap-3 hover:border-amber-400/40 transition-colors">
        <div className="h-12 w-12 shrink-0 rounded-xl border border-white/[0.15] bg-black/40 flex items-center justify-center">
          {resumeFileName ? (
            <FileText className="h-5 w-5 text-emerald-400" />
          ) : (
            <Upload className="h-5 w-5 accent-text" />
          )}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#FAF8F5] truncate">
            {resumeFileName ? resumeFileName : "Upload Resume (PDF / DOCX)"}
          </p>
          <p className="text-[11px] text-slate-400 truncate">
            {resumeStatusText || "Auto-extracts skills, edu & projects"}
          </p>
        </div>
        <input
          type="file"
          accept=".pdf,.docx"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onResumeSelect(f);
          }}
        />
      </label>
    </div>
  );
}

export function CareerAndSkillsSection({
  draft,
  setDraft,
}: {
  draft: ProfileDraft;
  setDraft: React.Dispatch<React.SetStateAction<ProfileDraft>>;
}) {
  const [skillInput, setSkillInput] = useState("");
  const [langInput, setLangInput] = useState("");

  const addSkill = () => {
    const clean = skillInput.trim();
    if (!clean) return;
    const parts = clean
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s && !draft.skills.includes(s));
    if (parts.length > 0) {
      setDraft((d) => ({ ...d, skills: [...d.skills, ...parts] }));
    }
    setSkillInput("");
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-300 mb-1">
            Professional Headline
          </label>
          <input
            value={draft.headline}
            onChange={(e) => setDraft((d) => ({ ...d, headline: e.target.value }))}
            placeholder="e.g., Final-Year AI & Backend Engineer"
            className="w-full rounded-lg border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-300 mb-1">
            Target Role
          </label>
          <input
            value={draft.targetRole}
            onChange={(e) => setDraft((d) => ({ ...d, targetRole: e.target.value }))}
            placeholder="e.g., Machine Learning Engineer"
            className="w-full rounded-lg border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-300 mb-1">
            Target Company
          </label>
          <input
            value={draft.targetCompany}
            onChange={(e) => setDraft((d) => ({ ...d, targetCompany: e.target.value }))}
            placeholder="e.g., Microsoft, Google, Zoho"
            className="w-full rounded-lg border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-300 mb-1">
            Location &amp; Phone
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={draft.location}
              onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
              placeholder="City, Country"
              className="w-full rounded-lg border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
            />
            <input
              value={draft.phone}
              onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))}
              placeholder="+91 ..."
              className="w-full rounded-lg border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <input
          value={draft.githubUrl}
          onChange={(e) => setDraft((d) => ({ ...d, githubUrl: e.target.value }))}
          placeholder="GitHub URL"
          className="w-full rounded-lg border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
        />
        <input
          value={draft.linkedinUrl}
          onChange={(e) => setDraft((d) => ({ ...d, linkedinUrl: e.target.value }))}
          placeholder="LinkedIn URL"
          className="w-full rounded-lg border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
        />
        <input
          value={draft.portfolioUrl}
          onChange={(e) => setDraft((d) => ({ ...d, portfolioUrl: e.target.value }))}
          placeholder="Portfolio / Website URL"
          className="w-full rounded-lg border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
        />
      </div>

      {/* Skills */}
      <div className="rounded-xl border border-white/[0.08] bg-inset/60 p-3.5 space-y-2.5">
        <label className="block text-[11px] font-semibold uppercase tracking-wider accent-text">
          Technical &amp; Core Skills
        </label>
        <div className="flex gap-2">
          <input
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSkill();
              }
            }}
            placeholder="Add skill (e.g., Python, Power BI, React, Docker — press Enter)"
            className="flex-1 rounded-lg border border-white/[0.12] bg-canvas px-3 py-1.5 text-xs text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
          />
          <button
            type="button"
            onClick={addSkill}
            className="accent-pill rounded-lg px-3 py-1.5 text-xs font-semibold"
          >
            Add
          </button>
        </div>
        {draft.skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {draft.skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-canvas px-2 py-0.5 text-[11px] text-slate-200"
              >
                {skill}
                <button
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({ ...d, skills: d.skills.filter((s) => s !== skill) }))
                  }
                  className="text-slate-400 hover:text-red-400 ml-0.5"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Education */}
      <div className="rounded-xl border border-white/[0.08] bg-inset/60 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FAF8F5]">
            <GraduationCap className="h-4 w-4 accent-text" />
            Education
          </span>
          <button
            type="button"
            onClick={() =>
              setDraft((d) => ({
                ...d,
                education: [
                  ...d.education,
                  { degree: "", institution: "", field_of_study: "", year: "", grade: "" },
                ],
              }))
            }
            className="inline-flex items-center gap-1 text-[11px] accent-text hover:underline"
          >
            <Plus className="h-3 w-3" /> Add Degree
          </button>
        </div>

        {draft.education.map((edu, idx) => (
          <div key={idx} className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
            <input
              value={edu.degree}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  education: d.education.map((x, i) => (i === idx ? { ...x, degree: e.target.value } : x)),
                }))
              }
              placeholder="B.Tech / M.S."
              className="rounded-lg border border-white/[0.1] bg-canvas px-2.5 py-1.5 text-xs text-[#FAF8F5]"
            />
            <input
              value={edu.field_of_study}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  education: d.education.map((x, i) =>
                    i === idx ? { ...x, field_of_study: e.target.value } : x
                  ),
                }))
              }
              placeholder="Computer Science / AI"
              className="rounded-lg border border-white/[0.1] bg-canvas px-2.5 py-1.5 text-xs text-[#FAF8F5]"
            />
            <input
              value={edu.institution}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  education: d.education.map((x, i) =>
                    i === idx ? { ...x, institution: e.target.value } : x
                  ),
                }))
              }
              placeholder="University / College"
              className="rounded-lg border border-white/[0.1] bg-canvas px-2.5 py-1.5 text-xs text-[#FAF8F5]"
            />
            <input
              value={edu.year}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  education: d.education.map((x, i) => (i === idx ? { ...x, year: e.target.value } : x)),
                }))
              }
              placeholder="Year (2026)"
              className="rounded-lg border border-white/[0.1] bg-canvas px-2.5 py-1.5 text-xs text-[#FAF8F5]"
            />
            <div className="flex gap-1.5">
              <input
                value={edu.grade}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    education: d.education.map((x, i) => (i === idx ? { ...x, grade: e.target.value } : x)),
                  }))
                }
                placeholder="CGPA / %"
                className="w-full rounded-lg border border-white/[0.1] bg-canvas px-2.5 py-1.5 text-xs text-[#FAF8F5]"
              />
              {draft.education.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      education: d.education.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-slate-400 hover:text-red-400 px-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Languages & Bio */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-300 mb-1">
            Languages Spoken (comma-separated)
          </label>
          <input
            value={langInput || draft.languagesSpoken.join(", ")}
            onChange={(e) => {
              setLangInput(e.target.value);
              setDraft((d) => ({
                ...d,
                languagesSpoken: e.target.value
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              }));
            }}
            placeholder="English, Tamil, Hindi"
            className="w-full rounded-lg border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-300 mb-1">
            Years of Experience &amp; Interview Language
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              max={60}
              step="0.5"
              value={draft.experienceYears}
              onChange={(e) =>
                setDraft((d) => ({ ...d, experienceYears: Number(e.target.value) }))
              }
              className="rounded-lg border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5]"
            />
            <select
              value={draft.preferredLanguage}
              onChange={(e) => setDraft((d) => ({ ...d, preferredLanguage: e.target.value }))}
              className="rounded-lg border border-white/[0.12] bg-inset px-2.5 py-2 text-xs text-[#FAF8F5]"
            >
              <option value="English">English</option>
              <option value="Tamil">Tamil</option>
              <option value="Hindi">Hindi</option>
            </select>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-medium text-slate-300 mb-1">
          Self-Introduction / Executive Bio
        </label>
        <textarea
          rows={2}
          value={draft.bio}
          onChange={(e) => setDraft((d) => ({ ...d, bio: e.target.value }))}
          placeholder="Brief 2-3 sentence summary about your background, core strengths, and what excites you..."
          className="w-full rounded-lg border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
        />
      </div>
    </div>
  );
}

export function ExperienceProjectsSection({
  draft,
  setDraft,
}: {
  draft: ProfileDraft;
  setDraft: React.Dispatch<React.SetStateAction<ProfileDraft>>;
}) {
  const [achText, setAchText] = useState(draft.achievements.join("\n"));

  return (
    <div className="space-y-4">
      {/* Experience & Internships */}
      <div className="rounded-xl border border-white/[0.08] bg-inset/60 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FAF8F5]">
            <Briefcase className="h-4 w-4 accent-text" />
            Work Experience &amp; Internships
          </span>
          <button
            type="button"
            onClick={() =>
              setDraft((d) => ({
                ...d,
                experience: [
                  ...d.experience,
                  { role: "", company: "", kind: "Internship", duration: "", highlights: "" },
                ],
              }))
            }
            className="inline-flex items-center gap-1 text-[11px] accent-text hover:underline"
          >
            <Plus className="h-3 w-3" /> Add Role
          </button>
        </div>

        {draft.experience.map((exp, idx) => (
          <div key={idx} className="space-y-2 rounded-lg border border-white/[0.06] bg-canvas/70 p-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                value={exp.role}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    experience: d.experience.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)),
                  }))
                }
                placeholder="Role (e.g., AI Intern)"
                className="rounded-lg border border-white/[0.1] bg-inset px-2.5 py-1.5 text-xs text-[#FAF8F5]"
              />
              <input
                value={exp.company}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    experience: d.experience.map((x, i) => (i === idx ? { ...x, company: e.target.value } : x)),
                  }))
                }
                placeholder="Company"
                className="rounded-lg border border-white/[0.1] bg-inset px-2.5 py-1.5 text-xs text-[#FAF8F5]"
              />
              <select
                value={exp.kind}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    experience: d.experience.map((x, i) => (i === idx ? { ...x, kind: e.target.value } : x)),
                  }))
                }
                className="rounded-lg border border-white/[0.1] bg-inset px-2 py-1.5 text-xs text-[#FAF8F5]"
              >
                <option value="Internship">Internship</option>
                <option value="Full-Time">Full-Time</option>
                <option value="Freelance">Freelance / Research</option>
              </select>
              <div className="flex gap-1.5">
                <input
                  value={exp.duration}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      experience: d.experience.map((x, i) =>
                        i === idx ? { ...x, duration: e.target.value } : x
                      ),
                    }))
                  }
                  placeholder="Duration (e.g., 6 mos)"
                  className="w-full rounded-lg border border-white/[0.1] bg-inset px-2.5 py-1.5 text-xs text-[#FAF8F5]"
                />
                {draft.experience.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({ ...d, experience: d.experience.filter((_, i) => i !== idx) }))
                    }
                    className="text-slate-400 hover:text-red-400 px-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
            <input
              value={exp.highlights}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  experience: d.experience.map((x, i) =>
                    i === idx ? { ...x, highlights: e.target.value } : x
                  ),
                }))
              }
              placeholder="Key deliverables & quantified impact (used by AI for deep follow-up questions)"
              className="w-full rounded-lg border border-white/[0.1] bg-inset px-2.5 py-1.5 text-xs text-[#FAF8F5]"
            />
          </div>
        ))}
      </div>

      {/* Projects */}
      <div className="rounded-xl border border-white/[0.08] bg-inset/60 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FAF8F5]">
            <FolderGit2 className="h-4 w-4 accent-text" />
            Projects (AI Cross-Questioning Target)
          </span>
          <button
            type="button"
            onClick={() =>
              setDraft((d) => ({
                ...d,
                projects: [...d.projects, { name: "", tech_stack: "", description: "", link: "" }],
              }))
            }
            className="inline-flex items-center gap-1 text-[11px] accent-text hover:underline"
          >
            <Plus className="h-3 w-3" /> Add Project
          </button>
        </div>

        {draft.projects.map((proj, idx) => (
          <div key={idx} className="space-y-2 rounded-lg border border-white/[0.06] bg-canvas/70 p-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={proj.name}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    projects: d.projects.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)),
                  }))
                }
                placeholder="Project Name (e.g., Aegis AI Firewall)"
                className="rounded-lg border border-white/[0.1] bg-inset px-2.5 py-1.5 text-xs text-[#FAF8F5]"
              />
              <input
                value={proj.tech_stack}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    projects: d.projects.map((x, i) =>
                      i === idx ? { ...x, tech_stack: e.target.value } : x
                    ),
                  }))
                }
                placeholder="Tech Stack (Python, FastAPI, React)"
                className="rounded-lg border border-white/[0.1] bg-inset px-2.5 py-1.5 text-xs text-[#FAF8F5]"
              />
              <div className="flex gap-1.5">
                <input
                  value={proj.link}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      projects: d.projects.map((x, i) => (i === idx ? { ...x, link: e.target.value } : x)),
                    }))
                  }
                  placeholder="GitHub / Demo URL"
                  className="w-full rounded-lg border border-white/[0.1] bg-inset px-2.5 py-1.5 text-xs text-[#FAF8F5]"
                />
                {draft.projects.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({ ...d, projects: d.projects.filter((_, i) => i !== idx) }))
                    }
                    className="text-slate-400 hover:text-red-400 px-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
            <input
              value={proj.description}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  projects: d.projects.map((x, i) =>
                    i === idx ? { ...x, description: e.target.value } : x
                  ),
                }))
              }
              placeholder="Architecture, problem solved, and challenges faced"
              className="w-full rounded-lg border border-white/[0.1] bg-inset px-2.5 py-1.5 text-xs text-[#FAF8F5]"
            />
          </div>
        ))}
      </div>

      {/* Certifications */}
      <div className="rounded-xl border border-white/[0.08] bg-inset/60 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FAF8F5]">
            <Award className="h-4 w-4 accent-text" />
            Certifications &amp; Licenses
          </span>
          <button
            type="button"
            onClick={() =>
              setDraft((d) => ({
                ...d,
                certifications: [
                  ...d.certifications,
                  { name: "", issuer: "", year: "", credential_id: "" },
                ],
              }))
            }
            className="inline-flex items-center gap-1 text-[11px] accent-text hover:underline"
          >
            <Plus className="h-3 w-3" /> Add Certification
          </button>
        </div>

        {draft.certifications.map((cert, idx) => (
          <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
            <input
              value={cert.name}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  certifications: d.certifications.map((x, i) =>
                    i === idx ? { ...x, name: e.target.value } : x
                  ),
                }))
              }
              placeholder="Certification Name"
              className="rounded-lg border border-white/[0.1] bg-canvas px-2.5 py-1.5 text-xs text-[#FAF8F5]"
            />
            <input
              value={cert.issuer}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  certifications: d.certifications.map((x, i) =>
                    i === idx ? { ...x, issuer: e.target.value } : x
                  ),
                }))
              }
              placeholder="Issuer (AWS, Microsoft, Coursera)"
              className="rounded-lg border border-white/[0.1] bg-canvas px-2.5 py-1.5 text-xs text-[#FAF8F5]"
            />
            <input
              value={cert.year}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  certifications: d.certifications.map((x, i) =>
                    i === idx ? { ...x, year: e.target.value } : x
                  ),
                }))
              }
              placeholder="Year"
              className="rounded-lg border border-white/[0.1] bg-canvas px-2.5 py-1.5 text-xs text-[#FAF8F5]"
            />
            <div className="flex gap-1.5">
              <input
                value={cert.credential_id}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    certifications: d.certifications.map((x, i) =>
                      i === idx ? { ...x, credential_id: e.target.value } : x
                    ),
                  }))
                }
                placeholder="Credential ID (Opt.)"
                className="w-full rounded-lg border border-white/[0.1] bg-canvas px-2.5 py-1.5 text-xs text-[#FAF8F5]"
              />
              {draft.certifications.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      certifications: d.certifications.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-slate-400 hover:text-red-400 px-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Achievements, Career Goal & Logistics */}
      <div className="rounded-xl border border-white/[0.08] bg-inset/60 p-3.5 space-y-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FAF8F5]">
          <Sparkles className="h-4 w-4 accent-text" />
          Achievements, Career Goal &amp; Readiness Details
        </span>

        <textarea
          rows={2}
          value={achText}
          onChange={(e) => {
            setAchText(e.target.value);
            setDraft((d) => ({
              ...d,
              achievements: e.target.value
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
            }));
          }}
          placeholder="Awards, hackathon wins, publications, open-source PRs (one per line)"
          className="w-full rounded-lg border border-white/[0.1] bg-canvas px-3 py-2 text-xs text-[#FAF8F5]"
        />

        <textarea
          rows={2}
          value={draft.careerGoal}
          onChange={(e) => setDraft((d) => ({ ...d, careerGoal: e.target.value }))}
          placeholder="Short & long-term career goal (used for HR & Hiring Manager alignment questions)"
          className="w-full rounded-lg border border-white/[0.1] bg-canvas px-3 py-2 text-xs text-[#FAF8F5]"
        />

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Work Mode</label>
            <select
              value={draft.workPreference}
              onChange={(e) => setDraft((d) => ({ ...d, workPreference: e.target.value }))}
              className="w-full rounded-lg border border-white/[0.1] bg-canvas px-2.5 py-1.5 text-xs text-[#FAF8F5]"
            >
              <option value="Hybrid / Remote">Hybrid / Remote</option>
              <option value="On-Site">On-Site</option>
              <option value="Remote Only">Remote Only</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Open to Relocation?</label>
            <select
              value={draft.relocationOpen}
              onChange={(e) => setDraft((d) => ({ ...d, relocationOpen: e.target.value }))}
              className="w-full rounded-lg border border-white/[0.1] bg-canvas px-2.5 py-1.5 text-xs text-[#FAF8F5]"
            >
              <option value="Yes">Yes</option>
              <option value="Flexible">Flexible</option>
              <option value="No">No</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
