import { useEffect, useState } from "react";
import { CheckCircle2, Save } from "lucide-react";
import {
  CareerAndSkillsSection,
  EMPTY_PROFILE_DRAFT,
  ExperienceProjectsSection,
  MediaUploadCard,
  type ProfileDraft,
  toDossierPayload,
} from "../components/CandidateProfileEditor";
import { Navbar } from "../components/Navbar";
import { api, resolveMediaUrl } from "../services/api";
import { useAuthStore } from "../stores/authStore";

export function SettingsPage() {
  const { user, fetchMe } = useAuthStore();
  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [defaultDifficulty, setDefaultDifficulty] = useState(
    user?.preferences?.default_difficulty ?? "intermediate"
  );
  const [draft, setDraft] = useState<ProfileDraft>(EMPTY_PROFILE_DRAFT);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [resumeFileName, setResumeFileName] = useState<string | null>(null);
  const [resumeStatusText, setResumeStatusText] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(user.full_name);
    setDefaultDifficulty(user.preferences?.default_difficulty ?? "intermediate");
    const d = user.profile?.dossier;
    setDraft({
      headline: user.profile?.headline ?? "",
      targetRole: user.profile?.target_role ?? "",
      targetCompany: user.profile?.target_company ?? "",
      experienceYears: user.profile?.experience_years ?? 0,
      preferredLanguage: user.preferences?.default_language ?? user.profile?.preferred_language ?? "English",
      bio: user.profile?.bio ?? "",
      phone: d?.phone ?? "",
      location: d?.location ?? "",
      linkedinUrl: d?.linkedin_url ?? "",
      githubUrl: d?.github_url ?? "",
      portfolioUrl: d?.portfolio_url ?? "",
      careerGoal: d?.career_goal ?? "",
      skills: d?.skills ?? [],
      education:
        d?.education && d.education.length > 0
          ? d.education
          : [{ degree: "", institution: "", field_of_study: "", year: "", grade: "" }],
      experience:
        d?.experience && d.experience.length > 0
          ? d.experience
          : [{ role: "", company: "", kind: "Internship", duration: "", highlights: "" }],
      projects:
        d?.projects && d.projects.length > 0
          ? d.projects
          : [{ name: "", tech_stack: "", description: "", link: "" }],
      certifications:
        d?.certifications && d.certifications.length > 0
          ? d.certifications
          : [{ name: "", issuer: "", year: "", credential_id: "" }],
      achievements: d?.achievements ?? [],
      languagesSpoken: d?.languages_spoken?.length ? d.languages_spoken : ["English"],
      workPreference: d?.extras?.work_preference ?? "Hybrid / Remote",
      relocationOpen: d?.extras?.relocation_open ?? "Yes",
    });
    setPhotoPreviewUrl(resolveMediaUrl(user.profile?.photo_url));
  }, [user]);

  const handlePhotoUpload = async (file: File) => {
    const localUrl = URL.createObjectURL(file);
    setPhotoPreviewUrl(localUrl);
    const form = new FormData();
    form.append("file", file);
    await api.post("/auth/me/photo", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    await fetchMe();
  };

  const handleResumeUpload = async (file: File) => {
    setResumeFileName(file.name);
    setResumeStatusText("Uploading & extracting sections...");
    const form = new FormData();
    form.append("file", file);
    const { data } = await api.post("/resumes/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    const skills: string[] = data.parsed_data?.skills || [];
    setDraft((prev) => ({
      ...prev,
      skills: Array.from(new Set([...(prev.skills || []), ...skills])),
    }));
    setResumeStatusText(`Saved & Indexed (${data.completeness_score}% completeness)`);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch("/auth/profile", {
        full_name: fullName,
        headline: draft.headline || null,
        target_role: draft.targetRole || null,
        target_company: draft.targetCompany || null,
        experience_years: Number(draft.experienceYears || 0),
        preferred_language: draft.preferredLanguage,
        bio: draft.bio || null,
        dossier: toDossierPayload(draft),
      });
      await api.patch("/auth/preferences", {
        default_language: draft.preferredLanguage,
        default_difficulty: defaultDifficulty,
      });
      await fetchMe();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-[#FAF8F5]">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="studio-surface-accent rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest accent-text">
                Complete Candidate Dossier
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#FAF8F5]">
                Profile, Resume &amp; Interview Preferences
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-400">
                Every photo, skill, degree, project, internship, and certification saved here feeds
                directly into your AI interviewer&apos;s personalized questions.
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.1] bg-inset px-4 py-2 text-right">
              <span className="text-[10px] font-mono uppercase text-slate-400 block">
                Profile Strength
              </span>
              <span className="font-mono text-lg font-bold accent-text">
                {user?.profile?.completeness_score ?? 25}%
              </span>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-6">
            <MediaUploadCard
              photoPreviewUrl={photoPreviewUrl}
              onPhotoSelect={handlePhotoUpload}
              resumeFileName={resumeFileName}
              onResumeSelect={handleResumeUpload}
              resumeStatusText={resumeStatusText}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-4 py-2.5 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Default Interview Difficulty
                </label>
                <select
                  value={defaultDifficulty}
                  onChange={(e) => setDefaultDifficulty(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-4 py-2.5 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>

            <CareerAndSkillsSection draft={draft} setDraft={setDraft} />
            <ExperienceProjectsSection draft={draft} setDraft={setDraft} />

            <div className="flex items-center justify-between pt-4 border-t border-white/[0.08]">
              {saved ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Full candidate dossier saved &amp; synced with AI interviewers
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                disabled={saving}
                className="btn-executive inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Full Profile"}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
