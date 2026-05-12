import { TheaterProgram } from '@/types';

interface ScholarshipScanResult {
  program: TheaterProgram;
  isScholarship: boolean;
  confidence: number;
  matchedKeywords: string[];
  summary: string;
}

const SCHOLARSHIP_KEYWORDS = [
  { term: 'no tuition', weight: 10, category: 'free' },
  { term: 'no tuition fees', weight: 10, category: 'free' },
  { term: 'completely free', weight: 10, category: 'free' },
  { term: 'fully funded', weight: 10, category: 'free' },
  { term: 'full scholarship', weight: 9, category: 'scholarship' },
  { term: 'full-tuition scholarship', weight: 9, category: 'scholarship' },
  { term: 'scholarship available', weight: 7, category: 'scholarship' },
  { term: 'scholarships available', weight: 7, category: 'scholarship' },
  { term: 'scholarship program', weight: 7, category: 'scholarship' },
  { term: 'stipend', weight: 8, category: 'paid' },
  { term: 'weekly stipend', weight: 8, category: 'paid' },
  { term: 'paid fellowship', weight: 9, category: 'paid' },
  { term: 'paid summer stock', weight: 8, category: 'paid' },
  { term: 'no tuition', weight: 10, category: 'free' },
  { term: 'housing provided', weight: 5, category: 'housing' },
  { term: 'housing is provided', weight: 5, category: 'housing' },
  { term: 'housing stipend', weight: 6, category: 'housing' },
  { term: 'meals provided', weight: 4, category: 'housing' },
  { term: 'need-based scholarship', weight: 7, category: 'scholarship' },
  { term: 'merit scholarship', weight: 7, category: 'scholarship' },
  { term: 'merit-based scholarship', weight: 7, category: 'scholarship' },
  { term: 'financial need', weight: 5, category: 'scholarship' },
  { term: 'tuition-free', weight: 10, category: 'free' },
  { term: 'free program', weight: 10, category: 'free' },
  { term: 'no cost', weight: 10, category: 'free' },
  { term: 'travel stipend', weight: 6, category: 'paid' },
  { term: 'health benefits', weight: 6, category: 'paid' },
  { term: 'health insurance', weight: 6, category: 'paid' },
  { term: 'professional development funds', weight: 5, category: 'paid' },
];

export function scanProgram(program: TheaterProgram): ScholarshipScanResult {
  const descriptionLower = program.description.toLowerCase();
  const scholarshipDetailsLower = (program.scholarshipDetails || '').toLowerCase();
  const combinedText = descriptionLower + ' ' + scholarshipDetailsLower;

  const matchedKeywords: string[] = [];
  let totalWeight = 0;
  let maxPossibleWeight = 0;

  for (const keyword of SCHOLARSHIP_KEYWORDS) {
    maxPossibleWeight += keyword.weight;
    if (combinedText.includes(keyword.term.toLowerCase())) {
      matchedKeywords.push(keyword.term);
      totalWeight += keyword.weight;
    }
  }

  const confidence = Math.min(100, Math.round((totalWeight / Math.min(maxPossibleWeight, 60)) * 100));
  const isScholarship = confidence >= 30;

  const freeTerms = matchedKeywords.filter((k) => {
    const kw = SCHOLARSHIP_KEYWORDS.find((sk) => sk.term === k);
    return kw?.category === 'free';
  });

  const scholarshipTerms = matchedKeywords.filter((k) => {
    const kw = SCHOLARSHIP_KEYWORDS.find((sk) => sk.term === k);
    return kw?.category === 'scholarship';
  });

  const paidTerms = matchedKeywords.filter((k) => {
    const kw = SCHOLARSHIP_KEYWORDS.find((sk) => sk.term === k);
    return kw?.category === 'paid';
  });

  let summary = '';
  if (freeTerms.length > 0) {
    summary = '🎓 Completely free program — no tuition required.';
  } else if (scholarshipTerms.length > 0 && paidTerms.length > 0) {
    summary = '💰 Scholarship available with stipend provided.';
  } else if (scholarshipTerms.length > 0) {
    summary = '📋 Scholarship opportunities available.';
  } else if (paidTerms.length > 0) {
    summary = '💵 Paid opportunity with stipend.';
  } else {
    summary = 'Tuition-based program. Financial aid may be limited.';
  }

  return {
    program,
    isScholarship,
    confidence,
    matchedKeywords,
    summary,
  };
}

export function scanAllPrograms(programs: TheaterProgram[]): ScholarshipScanResult[] {
  return programs.map(scanProgram).sort((a, b) => b.confidence - a.confidence);
}

export function getFreePrograms(programs: TheaterProgram[]): ScholarshipScanResult[] {
  return scanAllPrograms(programs).filter((r) => {
    const freeKeywords = r.matchedKeywords.filter((k) => {
      const kw = SCHOLARSHIP_KEYWORDS.find((sk) => sk.term === k);
      return kw?.category === 'free';
    });
    return freeKeywords.length > 0;
  });
}

export function getScholarshipPrograms(programs: TheaterProgram[]): ScholarshipScanResult[] {
  return scanAllPrograms(programs).filter((r) => r.isScholarship);
}
