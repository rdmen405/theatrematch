export interface ActorProfile {
  id: string;
  userId: string;
  name: string;
  age: number;
  vocalRange: VocalRange;
  location: string;
  experienceLevel: ExperienceLevel;
  bio: string;
  role: 'actor' | 'theater';
  theaterCompany: string | null;
  theaterWebsite: string | null;
  isMinor: boolean;
  parentEmail: string | null;
  parentConsent: boolean;
  parentConsentDate: string | null;
  alertsEnabled: boolean;
  alertEmail: string | null;
  alertPhone: string | null;
  alertForPrograms: boolean;
  alertForAuditions: boolean;
  alertMinScore: number;
  createdAt: string;
  updatedAt: string;
}

export type VocalRange = 
  | 'Soprano'
  | 'Mezzo-Soprano'
  | 'Alto'
  | 'Tenor'
  | 'Baritone'
  | 'Bass'
  | 'Countertenor';

export type ExperienceLevel = 
  | 'Beginner'
  | 'Intermediate'
  | 'Advanced'
  | 'Professional';

export interface TheaterProgram {
  id: string;
  name: string;
  theater: string;
  location: string;
  type: ProgramType;
  description: string;
  vocalRangeNeeded: VocalRange[];
  ageRange: { min: number; max: number };
  experienceLevel: ExperienceLevel;
  isScholarship: boolean;
  scholarshipDetails: string | null;
  deadline: string;
  startDate: string;
  duration: string;
  stipend: string | null;
  tuition: string | null;
  url: string;
  imageUrl: string;
  submittedBy: string | null;
  submittedByTheater: string | null;
}

export type ProgramType = 
  | 'Summer Stock'
  | 'Regional Theater'
  | 'Training Conservatory'
  | 'Apprenticeship'
  | 'Workshop'
  | 'Fellowship';

export interface MatchResult {
  program: TheaterProgram;
  score: number;
  breakdown: MatchBreakdown;
  isHighMatch: boolean;
}

export interface MatchBreakdown {
  vocalRangeScore: number;
  ageScore: number;
  locationScore: number;
  experienceScore: number;
  scholarshipBonus: number;
}

export interface AuditionRole {
  name: string;
  ageRange: { min: number; max: number };
  vocalRange: VocalRange | null;
  gender: string;
  description: string;
}

export interface Audition {
  id: string;
  showName: string;
  theater: string;
  location: string;
  type: AuditionType;
  description: string;
  roles: AuditionRole[];
  auditionDate: string;
  callbackDate: string | null;
  rehearsalStart: string | null;
  performanceDates: string | null;
  isPaid: boolean;
  payDetails: string | null;
  isUnion: boolean;
  unionDetails: string | null;
  url: string;
  imageUrl: string;
  status: 'active' | 'pending_review';
  submittedBy: string | null;
  submittedByTheater: string | null;
  createdAt: string;
}

export type AuditionType = 'Musical' | 'Play' | 'Opera' | 'Commercial' | 'Film/TV' | 'Workshop';

export interface Notification {
  id: string;
  userId: string;
  programId: string;
  programName: string;
  theaterName: string;
  matchScore: number;
  type: 'email' | 'sms';
  status: 'pending' | 'sent' | 'failed';
  createdAt: string;
  sentAt: string | null;
}

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}
