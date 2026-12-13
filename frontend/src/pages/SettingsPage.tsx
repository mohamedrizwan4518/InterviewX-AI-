import { useState } from "react";
import { CheckCircle2, Save } from "lucide-react";
import { Navbar } from "../components/Navbar";
import { api } from "../services/api";
import { useAuthStore } from "../stores/authStore";

export function SettingsPage() {
  const { user, fetchMe } = useAuthStore();
  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [targetRole, setTargetRole] = useState(user?.profile?.target_role ?? "");
  const [targetCompany, setTargetCompany] = useState(user?.profile?.target_company ?? "");
  const [experienceYears, setExperienceYears] = useState(user?.profile?.experience_years ?? 0);
  const [defaultLanguage, setDefaultLanguage] = useState(
    user?.preferences?.default_language ?? "English"
  );
  const [defaultDifficulty, setDefaultDifficulty] = useState(
    user?.preferences?.default_difficulty ?? "intermediate"
  );
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.patch("/auth/profile", {
      full_name: fullName,
      target_role: targetRole,
      target_company: targetCompany,
      experience_years: Number(experienceYears),
    });
    await api.patch("/auth/preferences", {
      default_language: defaultLanguage,
      default_difficulty: defaultDifficulty,
    });
    await fetchMe();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="min-h-screen bg-canvas text-[#FAF8F5]">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="glass-card p-8">
          <h1 className="font-display text-2xl font-bold text-[#FAF8F5]">
            Candidate Profile &amp; Preferences
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Customize your career target and default interview simulation settings.
          </p>

          <form onSubmit={handleSave} className="mt-6 space-y-5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-white/[0.12] bg-inset px-4 py-2.5 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Target Role
                </label>
                <input
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-4 py-2.5 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Target Company
                </label>
                <input
                  value={targetCompany}
                  onChange={(e) => setTargetCompany(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-4 py-2.5 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Experience (Years)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-4 py-2.5 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Preferred Language
                </label>
                <select
                  value={defaultLanguage}
                  onChange={(e) => setDefaultLanguage(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-4 py-2.5 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
                >
                  <option value="English">English</option>
                  <option value="Tamil">Tamil</option>
                  <option value="Hindi">Hindi</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Default Difficulty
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

            <div className="flex items-center justify-between pt-4 border-t border-white/[0.08]">
              {saved ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Settings saved
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="btn-executive inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
              >
                <Save className="h-4 w-4" />
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
