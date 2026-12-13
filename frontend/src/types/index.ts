export interface EducationEntry {
  degree: string;
  institution: string;
  field_of_study: string;
  year: string;
  grade: string;
}

export interface ExperienceEntry {
  role: string;
  company: string;
  kind: string;
  duration: string;
  highlights: string;
}

export interface ProjectEntry {
  name: string;
  tech_stack: string;
  description: string;
  link: string;
}

export interface CertificationEntry {
  name: string;
  issuer: string;
  year: string;
  credential_id: string;
}

export interface CandidateDossier {
  phone: string | null;
  location: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  portfolio_url: string | null;
  career_goal: string | null;
  skills: string[];
  education: EducationEntry[];
  experience: ExperienceEntry[];
  projects: ProjectEntry[];
  certifications: CertificationEntry[];
  achievements: string[];
  languages_spoken: string[];
  extras: Record<string, string>;
}

export interface UserProfile {
  headline: string | null;
  target_role: string | null;
  target_company: string | null;
  experience_years: number;
  preferred_language: string;
  bio: string | null;
  weak_skills: string[];
  recommended_prep: string[];
  photo_url?: string | null;
  completeness_score?: number;
  dossier?: CandidateDossier | null;
}

export interface UserPreferences {
  preferred_interviewer_slug: string | null;
  default_difficulty: string;
  default_duration_minutes: number;
  default_language: string;
  recording_consent_default: boolean;
  captions_enabled: boolean;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: "candidate" | "admin";
  subscription_tier: string;
  is_verified: boolean;
  created_at: string;
  profile: UserProfile | null;
  preferences: UserPreferences | null;
}

export interface Interviewer {
  id: string;
  slug: string;
  name: string;
  role_title: string;
  gender_presentation: "male" | "female";
  specialty: string;
  personality: string;
  interview_style: string;
  voice_name: string;
  accent: string;
  avatar_provider: string;
  provider_avatar_id: string | null;
  provider_persona_id: string | null;
  preview_video_url?: string | null;
  preview_image_url?: string | null;
  bio: string;
  is_ai_generated: boolean;
}

export interface Company {
  id: string;
  name: string;
  industry: string;
  interview_style: string;
  focus_areas: string[];
  description: string;
}

export interface Resume {
  id: string;
  filename: string;
  file_type: string;
  parsed_data: {
    candidate_name?: string;
    email?: string;
    skills: string[];
    education: string[];
    projects: string[];
    experience: string[];
    certifications: string[];
    achievements: string[];
    word_count: number;
  };
  completeness_score: number;
  is_active: boolean;
  created_at: string;
}

export interface JobDescription {
  id: string;
  title: string;
  company_name: string | null;
  extracted_data: {
    required_skills: string[];
    matched_skills: string[];
    missing_skills: string[];
    match_score: number;
  };
  match_score: number;
  missing_skills: string[];
  created_at: string;
}

export type ConversationalState =
  | "idle"
  | "speaking"
  | "listening"
  | "thinking"
  | "interrupted"
  | "reconnecting";

export interface InterviewSession {
  id: string;
  title: string;
  interview_mode: string;
  difficulty: string;
  language: string;
  duration_minutes: number;
  company_name: string | null;
  target_role: string | null;
  personality: string;
  status: string;
  conversational_state: ConversationalState;
  recording_consent: boolean;
  is_panel_mode: boolean;
  external_avatar_session_id: string | null;
  external_avatar_url: string | null;
  overall_score: number | null;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  interviewer: Interviewer | null;
}

export interface TranscriptEntry {
  id: string;
  speaker_type: "ai_interviewer" | "candidate" | "system";
  speaker_name: string;
  text: string;
  timestamp_ms: number;
  was_interrupted: boolean;
  created_at: string;
}

export interface InterviewEvaluation {
  id: string;
  session_id: string;
  overall_score: number;
  technical_score: number;
  communication_score: number;
  relevance_score: number;
  problem_solving_score: number;
  project_understanding_score: number;
  strengths: string[];
  weaknesses: string[];
  missing_concepts: string[];
  better_approaches: string[];
  recommended_topics: string[];
  suggested_questions: string[];
  summary: string;
  created_at: string;
}

export interface ProviderStatusItem {
  name: string;
  category: string;
  configured: boolean;
  mode: string;
  details: string;
  required_env_vars: string[];
}

export interface SystemProvidersStatus {
  avatar_providers: ProviderStatusItem[];
  voice_and_llm_providers: ProviderStatusItem[];
  active_avatar_provider: string | null;
  active_llm_provider: string | null;
  realtime_voice_ready: boolean;
  photorealistic_avatar_ready: boolean;
}

export interface DashboardSummary {
  welcome_name: string;
  target_role: string | null;
  target_company: string | null;
  total_interviews: number;
  completed_interviews: number;
  average_score: number;
  technical_performance: number;
  communication_performance: number;
  weak_skill_areas: string[];
  recommended_preparation: string[];
  resume_status: {
    uploaded: boolean;
    filename: string | null;
    completeness_score: number;
    skills_count: number;
    skills: string[];
  };
  job_match_overview: {
    title: string;
    company_name: string | null;
    match_score: number;
    missing_skills: string[];
  } | null;
  progress_series: Array<{
    label: string;
    overall: number;
    technical: number;
    communication: number;
  }>;
  recent_interviews: Array<{
    id: string;
    title: string;
    interview_mode: string;
    company_name: string | null;
    status: string;
    overall_score: number | null;
    created_at: string;
  }>;
  upcoming_sessions: Array<{
    id: string;
    title: string;
    interview_mode: string;
    difficulty: string;
    status: string;
    created_at: string;
  }>;
}
