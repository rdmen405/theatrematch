import { ActorProfile, TheaterProgram, MatchResult, MatchBreakdown } from '@/types';

const VOCAL_RANGE_WEIGHT = 0.30;
const AGE_WEIGHT = 0.25;
const LOCATION_WEIGHT = 0.20;
const EXPERIENCE_WEIGHT = 0.15;
const SCHOLARSHIP_WEIGHT = 0.10;

const HIGH_MATCH_THRESHOLD = 75;

function vocalRangeMatch(actor: ActorProfile, program: TheaterProgram): number {
  if (program.vocalRangeNeeded.includes(actor.vocalRange)) {
    return 100;
  }
  return 0;
}

function ageMatch(actor: ActorProfile, program: TheaterProgram): number {
  const { min, max } = program.ageRange;
  if (actor.age >= min && actor.age <= max) {
    const range = max - min;
    const midpoint = min + range / 2;
    const distance = Math.abs(actor.age - midpoint);
    const maxDistance = range / 2;
    return Math.max(60, 100 - (distance / maxDistance) * 40);
  }
  if (actor.age < min) {
    const gap = min - actor.age;
    return Math.max(0, 50 - gap * 10);
  }
  const gap = actor.age - max;
  return Math.max(0, 50 - gap * 10);
}

function locationMatch(actor: ActorProfile, program: TheaterProgram): number {
  const actorState = extractState(actor.location);
  const programState = extractState(program.location);

  if (actorState && programState && actorState === programState) {
    return 100;
  }

  const actorRegion = getRegion(actor.location);
  const programRegion = getRegion(program.location);

  if (actorRegion && programRegion && actorRegion === programRegion) {
    return 65;
  }

  return 30;
}

function extractState(location: string): string | null {
  const stateAbbreviations: Record<string, string> = {
    'AL': 'AL', 'AK': 'AK', 'AZ': 'AZ', 'AR': 'AR', 'CA': 'CA',
    'CO': 'CO', 'CT': 'CT', 'DE': 'DE', 'FL': 'FL', 'GA': 'GA',
    'HI': 'HI', 'ID': 'ID', 'IL': 'IL', 'IN': 'IN', 'IA': 'IA',
    'KS': 'KS', 'KY': 'KY', 'LA': 'LA', 'ME': 'ME', 'MD': 'MD',
    'MA': 'MA', 'MI': 'MI', 'MN': 'MN', 'MS': 'MS', 'MO': 'MO',
    'MT': 'MT', 'NE': 'NE', 'NV': 'NV', 'NH': 'NH', 'NJ': 'NJ',
    'NM': 'NM', 'NY': 'NY', 'NC': 'NC', 'ND': 'ND', 'OH': 'OH',
    'OK': 'OK', 'OR': 'OR', 'PA': 'PA', 'RI': 'RI', 'SC': 'SC',
    'SD': 'SD', 'TN': 'TN', 'TX': 'TX', 'UT': 'UT', 'VT': 'VT',
    'VA': 'VA', 'WA': 'WA', 'WV': 'WV', 'WI': 'WI', 'WY': 'WY',
    'DC': 'DC',
  };

  for (const abbr of Object.keys(stateAbbreviations)) {
    const regex = new RegExp(`\\b${abbr}\\b`, 'i');
    if (regex.test(location)) return abbr;
  }
  return null;
}

function getRegion(location: string): string | null {
  const state = extractState(location);
  if (!state) return null;

  const northeast = ['ME', 'NH', 'VT', 'MA', 'RI', 'CT', 'NY', 'NJ', 'PA'];
  const midwest = ['OH', 'MI', 'IN', 'IL', 'WI', 'MN', 'IA', 'MO', 'KS', 'NE', 'SD', 'ND'];
  const south = ['DE', 'MD', 'DC', 'VA', 'WV', 'KY', 'TN', 'NC', 'SC', 'GA', 'FL', 'AL', 'MS', 'LA', 'AR', 'TX', 'OK'];
  const west = ['MT', 'WY', 'CO', 'NM', 'AZ', 'UT', 'ID', 'WA', 'OR', 'NV', 'CA', 'AK', 'HI'];

  if (northeast.includes(state)) return 'Northeast';
  if (midwest.includes(state)) return 'Midwest';
  if (south.includes(state)) return 'South';
  if (west.includes(state)) return 'West';
  return null;
}

function experienceMatch(actor: ActorProfile, program: TheaterProgram): number {
  const levels: Record<string, number> = {
    'Beginner': 1,
    'Intermediate': 2,
    'Advanced': 3,
    'Professional': 4,
  };

  const actorLevel = levels[actor.experienceLevel];
  const programLevel = levels[program.experienceLevel];
  const diff = Math.abs(actorLevel - programLevel);

  if (diff === 0) return 100;
  if (diff === 1) return 75;
  if (diff === 2) return 40;
  return 15;
}

function scholarshipBonus(program: TheaterProgram): number {
  if (!program.tuition && program.stipend) return 100;
  if (!program.tuition) return 85;
  if (program.isScholarship && program.stipend) return 70;
  if (program.isScholarship) return 50;
  return 0;
}

export function calculateMatchScore(actor: ActorProfile, program: TheaterProgram): MatchResult {
  const vocalRangeScore = vocalRangeMatch(actor, program);
  const ageScore = ageMatch(actor, program);
  const locationScore = locationMatch(actor, program);
  const experienceScore = experienceMatch(actor, program);
  const scholarshipBonusScore = scholarshipBonus(program);

  const totalScore =
    vocalRangeScore * VOCAL_RANGE_WEIGHT +
    ageScore * AGE_WEIGHT +
    locationScore * LOCATION_WEIGHT +
    experienceScore * EXPERIENCE_WEIGHT +
    scholarshipBonusScore * SCHOLARSHIP_WEIGHT;

  const breakdown: MatchBreakdown = {
    vocalRangeScore,
    ageScore,
    locationScore,
    experienceScore,
    scholarshipBonus: scholarshipBonusScore,
  };

  return {
    program,
    score: Math.round(totalScore),
    breakdown,
    isHighMatch: totalScore >= HIGH_MATCH_THRESHOLD,
  };
}

export function getAllMatches(actor: ActorProfile, programs: TheaterProgram[]): MatchResult[] {
  return programs
    .map((program) => calculateMatchScore(actor, program))
    .sort((a, b) => b.score - a.score);
}

export function getHighMatches(actor: ActorProfile, programs: TheaterProgram[]): MatchResult[] {
  return getAllMatches(actor, programs).filter((m) => m.isHighMatch);
}
