import { supabase } from '@/integrations/supabase/client';
import { ActorProfile, Audition, Notification, TheaterProgram } from '@/types';

// ─── Profiles ───────────────────────────────────────────────

export async function getProfileByUserId(userId: string): Promise<ActorProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !data) return null;

  return {
    id: data.id,
    userId: data.id,
    name: data.name,
    age: data.age,
    vocalRange: data.vocal_range,
    location: data.location,
    experienceLevel: data.experience_level,
    bio: data.bio || '',
    role: data.role || 'actor',
    theaterCompany: data.theater_company || null,
    theaterWebsite: data.theater_website || null,
    isMinor: data.is_minor || false,
    parentEmail: data.parent_email || null,
    parentConsent: data.parent_consent || false,
    parentConsentDate: data.parent_consent_date || null,
    alertsEnabled: data.alerts_enabled || false,
    alertEmail: data.alert_email || null,
    alertPhone: data.alert_phone || null,
    alertForPrograms: data.alert_for_programs !== false,
    alertForAuditions: data.alert_for_auditions !== false,
    alertMinScore: data.alert_min_score || 70,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function saveProfile(profile: ActorProfile): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .upsert({
      id: profile.userId,
      name: profile.name,
      age: profile.age,
      vocal_range: profile.vocalRange,
      location: profile.location,
      experience_level: profile.experienceLevel,
      bio: profile.bio,
      role: profile.role,
      theater_company: profile.theaterCompany,
      theater_website: profile.theaterWebsite,
      is_minor: profile.isMinor,
      parent_email: profile.parentEmail,
      parent_consent: profile.parentConsent,
      parent_consent_date: profile.parentConsentDate,
      alerts_enabled: profile.alertsEnabled,
      alert_email: profile.alertEmail,
      alert_phone: profile.alertPhone,
      alert_for_programs: profile.alertForPrograms,
      alert_for_auditions: profile.alertForAuditions,
      alert_min_score: profile.alertMinScore,
      updated_at: new Date().toISOString(),
    });

  if (error) {
    console.error('[storage] Error saving profile:', error);
    throw error;
  }
}

// ─── Theater Programs ───────────────────────────────────────

export async function getTheaterPrograms(): Promise<TheaterProgram[]> {
  const { data, error } = await supabase
    .from('theater_programs')
    .select('*')
    .eq('status', 'active')
    .order('name');

  if (error || !data) return [];

  return data.map((p: any) => ({
    id: p.id,
    name: p.name,
    theater: p.theater,
    location: p.location,
    type: p.type,
    description: p.description,
    vocalRangeNeeded: p.vocal_range_needed,
    ageRange: { min: p.age_min, max: p.age_max },
    experienceLevel: p.experience_level,
    isScholarship: p.is_scholarship,
    scholarshipDetails: p.scholarship_details,
    deadline: p.deadline,
    startDate: p.start_date,
    duration: p.duration,
    stipend: p.stipend,
    tuition: p.tuition,
    url: p.url,
    imageUrl: p.image_url,
    submittedBy: p.submitted_by || null,
    submittedByTheater: p.submitted_by_theater || null,
  }));
}

export async function getPendingPrograms(): Promise<TheaterProgram[]> {
  const { data, error } = await supabase
    .from('theater_programs')
    .select('*')
    .eq('status', 'pending_review')
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  return data.map((p: any) => ({
    id: p.id,
    name: p.name,
    theater: p.theater,
    location: p.location,
    type: p.type,
    description: p.description,
    vocalRangeNeeded: p.vocal_range_needed,
    ageRange: { min: p.age_min, max: p.age_max },
    experienceLevel: p.experience_level,
    isScholarship: p.is_scholarship,
    scholarshipDetails: p.scholarship_details,
    deadline: p.deadline,
    startDate: p.start_date,
    duration: p.duration,
    stipend: p.stipend,
    tuition: p.tuition,
    url: p.url,
    imageUrl: p.image_url,
    submittedBy: p.submitted_by || null,
    submittedByTheater: p.submitted_by_theater || null,
  }));
}

export async function approveProgram(id: string): Promise<void> {
  const { error } = await supabase
    .from('theater_programs')
    .update({ status: 'active' })
    .eq('id', id);

  if (error) throw error;

  // Trigger alerts for the newly approved program
  const { data: program } = await supabase
    .from('theater_programs')
    .select('name, theater, location')
    .eq('id', id)
    .single();

  if (program) {
    triggerAlerts('new_program', id, program.name, program.theater, program.location);
  }
}

async function triggerAlerts(
  type: 'new_program' | 'new_audition',
  entityId: string,
  entityName: string,
  theaterName: string,
  location: string
) {
  try {
    await supabase.functions.invoke('send-alerts', {
      body: {
        type,
        entity_id: entityId,
        entity_name: entityName,
        theater_name: theaterName,
        location,
      },
    });
  } catch (err) {
    console.error('[storage] Failed to trigger alerts:', err);
  }
}

// ─── Notifications ──────────────────────────────────────────

export async function getNotificationsByUserId(userId: string): Promise<Notification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  return data.map((n: any) => ({
    id: n.id,
    userId: n.user_id,
    programId: n.program_id,
    programName: n.program_name,
    theaterName: n.theater_name,
    matchScore: n.match_score,
    type: n.type,
    status: n.status,
    createdAt: n.created_at,
    sentAt: n.sent_at,
  }));
}

export async function saveNotification(notification: Notification): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .insert({
      user_id: notification.userId,
      program_id: notification.programId,
      program_name: notification.programName,
      theater_name: notification.theaterName,
      match_score: notification.matchScore,
      type: notification.type,
      status: notification.status,
      created_at: notification.createdAt,
      sent_at: notification.sentAt,
    });

  if (error) {
    console.error('[storage] Error saving notification:', error);
    throw error;
  }
}

// ─── Admin: Program CRUD ────────────────────────────────────

export async function createProgram(program: Omit<TheaterProgram, 'id'>): Promise<TheaterProgram> {
  const { data, error } = await supabase
    .from('theater_programs')
    .insert({
      name: program.name,
      theater: program.theater,
      location: program.location,
      type: program.type,
      description: program.description,
      vocal_range_needed: program.vocalRangeNeeded,
      age_min: program.ageRange.min,
      age_max: program.ageRange.max,
      experience_level: program.experienceLevel,
      is_scholarship: program.isScholarship,
      scholarship_details: program.scholarshipDetails,
      deadline: program.deadline,
      start_date: program.startDate,
      duration: program.duration,
      stipend: program.stipend,
      tuition: program.tuition,
      url: program.url,
      image_url: program.imageUrl,
    })
    .select()
    .single();

  if (error) throw error;

  const result = {
    id: data.id,
    name: data.name,
    theater: data.theater,
    location: data.location,
    type: data.type,
    description: data.description,
    vocalRangeNeeded: data.vocal_range_needed,
    ageRange: { min: data.age_min, max: data.age_max },
    experienceLevel: data.experience_level,
    isScholarship: data.is_scholarship,
    scholarshipDetails: data.scholarship_details,
    deadline: data.deadline,
    startDate: data.start_date,
    duration: data.duration,
    stipend: data.stipend,
    tuition: data.tuition,
    url: data.url,
    imageUrl: data.image_url,
  };

  // Trigger alerts for new active program
  triggerAlerts('new_program', data.id, data.name, data.theater, data.location);

  return result;
}

export async function updateProgram(id: string, program: Omit<TheaterProgram, 'id'>): Promise<void> {
  const { error } = await supabase
    .from('theater_programs')
    .update({
      name: program.name,
      theater: program.theater,
      location: program.location,
      type: program.type,
      description: program.description,
      vocal_range_needed: program.vocalRangeNeeded,
      age_min: program.ageRange.min,
      age_max: program.ageRange.max,
      experience_level: program.experienceLevel,
      is_scholarship: program.isScholarship,
      scholarship_details: program.scholarshipDetails,
      deadline: program.deadline,
      start_date: program.startDate,
      duration: program.duration,
      stipend: program.stipend,
      tuition: program.tuition,
      url: program.url,
      image_url: program.imageUrl,
    })
    .eq('id', id);

  if (error) throw error;
}

export async function deleteProgram(id: string): Promise<void> {
  const { error } = await supabase
    .from('theater_programs')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// ─── Admin: Bulk Import ─────────────────────────────────────

export async function bulkCreatePrograms(programs: Omit<TheaterProgram, 'id'>[]): Promise<{ success: number; errors: string[] }> {
  const errors: string[] = [];
  let success = 0;

  for (let i = 0; i < programs.length; i++) {
    const program = programs[i];
    try {
      const { error } = await supabase
        .from('theater_programs')
        .insert({
          name: program.name,
          theater: program.theater,
          location: program.location,
          type: program.type,
          description: program.description,
          vocal_range_needed: program.vocalRangeNeeded,
          age_min: program.ageRange.min,
          age_max: program.ageRange.max,
          experience_level: program.experienceLevel,
          is_scholarship: program.isScholarship,
          scholarship_details: program.scholarshipDetails || null,
          deadline: program.deadline,
          start_date: program.startDate,
          duration: program.duration,
          stipend: program.stipend || null,
          tuition: program.tuition || null,
          url: program.url,
          image_url: program.imageUrl,
          status: 'pending_review',
        });

      if (error) {
        errors.push(`Row ${i + 2}: ${error.message}`);
      } else {
        success++;
      }
    } catch (err: any) {
      errors.push(`Row ${i + 2}: ${err.message}`);
    }
  }

  return { success, errors };
}

// ─── Auditions ──────────────────────────────────────────────

export async function getAuditions(): Promise<Audition[]> {
  const { data, error } = await supabase
    .from('auditions')
    .select('*')
    .eq('status', 'active')
    .order('audition_date');

  if (error || !data) return [];

  return data.map((a: any) => ({
    id: a.id,
    showName: a.show_name,
    theater: a.theater,
    location: a.location,
    type: a.type,
    description: a.description,
    roles: a.roles || [],
    auditionDate: a.audition_date,
    callbackDate: a.callback_date,
    rehearsalStart: a.rehearsal_start,
    performanceDates: a.performance_dates,
    isPaid: a.is_paid,
    payDetails: a.pay_details,
    isUnion: a.is_union,
    unionDetails: a.union_details,
    url: a.url,
    imageUrl: a.image_url,
    status: a.status,
    submittedBy: a.submitted_by || null,
    submittedByTheater: a.submitted_by_theater || null,
    createdAt: a.created_at,
  }));
}

export async function getPendingAuditions(): Promise<Audition[]> {
  const { data, error } = await supabase
    .from('auditions')
    .select('*')
    .eq('status', 'pending_review')
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  return data.map((a: any) => ({
    id: a.id,
    showName: a.show_name,
    theater: a.theater,
    location: a.location,
    type: a.type,
    description: a.description,
    roles: a.roles || [],
    auditionDate: a.audition_date,
    callbackDate: a.callback_date,
    rehearsalStart: a.rehearsal_start,
    performanceDates: a.performance_dates,
    isPaid: a.is_paid,
    payDetails: a.pay_details,
    isUnion: a.is_union,
    unionDetails: a.union_details,
    url: a.url,
    imageUrl: a.image_url,
    status: a.status,
    submittedBy: a.submitted_by || null,
    submittedByTheater: a.submitted_by_theater || null,
    createdAt: a.created_at,
  }));
}

export async function createAudition(audition: Omit<Audition, 'id' | 'createdAt'>): Promise<Audition> {
  const { data, error } = await supabase
    .from('auditions')
    .insert({
      show_name: audition.showName,
      theater: audition.theater,
      location: audition.location,
      type: audition.type,
      description: audition.description,
      roles: audition.roles,
      audition_date: audition.auditionDate,
      callback_date: audition.callbackDate,
      rehearsal_start: audition.rehearsalStart,
      performance_dates: audition.performanceDates,
      is_paid: audition.isPaid,
      pay_details: audition.payDetails,
      is_union: audition.isUnion,
      union_details: audition.unionDetails,
      url: audition.url,
      image_url: audition.imageUrl,
      status: 'active',
    })
    .select()
    .single();

  if (error) throw error;

  const result = {
    id: data.id,
    showName: data.show_name,
    theater: data.theater,
    location: data.location,
    type: data.type,
    description: data.description,
    roles: data.roles || [],
    auditionDate: data.audition_date,
    callbackDate: data.callback_date,
    rehearsalStart: data.rehearsal_start,
    performanceDates: data.performance_dates,
    isPaid: data.is_paid,
    payDetails: data.pay_details,
    isUnion: data.is_union,
    unionDetails: data.union_details,
    url: data.url,
    imageUrl: data.image_url,
    status: data.status,
    createdAt: data.created_at,
  };

  triggerAlerts('new_audition', data.id, data.show_name, data.theater, data.location);

  return result;
}

export async function updateAudition(id: string, audition: Omit<Audition, 'id' | 'createdAt'>): Promise<void> {
  const { error } = await supabase
    .from('auditions')
    .update({
      show_name: audition.showName,
      theater: audition.theater,
      location: audition.location,
      type: audition.type,
      description: audition.description,
      roles: audition.roles,
      audition_date: audition.auditionDate,
      callback_date: audition.callbackDate,
      rehearsal_start: audition.rehearsalStart,
      performance_dates: audition.performanceDates,
      is_paid: audition.isPaid,
      pay_details: audition.payDetails,
      is_union: audition.isUnion,
      union_details: audition.unionDetails,
      url: audition.url,
      image_url: audition.imageUrl,
    })
    .eq('id', id);

  if (error) throw error;
}

export async function deleteAudition(id: string): Promise<void> {
  const { error } = await supabase
    .from('auditions')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function approveAudition(id: string): Promise<void> {
  const { error } = await supabase
    .from('auditions')
    .update({ status: 'active' })
    .eq('id', id);

  if (error) throw error;

  // Trigger alerts for the newly approved audition
  const { data: audition } = await supabase
    .from('auditions')
    .select('show_name, theater, location')
    .eq('id', id)
    .single();

  if (audition) {
    triggerAlerts('new_audition', id, audition.show_name, audition.theater, audition.location);
  }
}

export async function bulkCreateAuditions(auditions: Omit<Audition, 'id' | 'createdAt'>[]): Promise<{ success: number; errors: string[] }> {
  const errors: string[] = [];
  let success = 0;

  for (let i = 0; i < auditions.length; i++) {
    const a = auditions[i];
    try {
      const { error } = await supabase
        .from('auditions')
        .insert({
          show_name: a.showName,
          theater: a.theater,
          location: a.location,
          type: a.type,
          description: a.description,
          roles: a.roles,
          audition_date: a.auditionDate,
          callback_date: a.callbackDate,
          rehearsal_start: a.rehearsalStart,
          performance_dates: a.performanceDates,
          is_paid: a.isPaid,
          pay_details: a.payDetails,
          is_union: a.isUnion,
          union_details: a.unionDetails,
          url: a.url,
          image_url: a.imageUrl,
          status: 'pending_review',
        });

      if (error) {
        errors.push(`Row ${i + 2}: ${error.message}`);
      } else {
        success++;
      }
    } catch (err: any) {
      errors.push(`Row ${i + 2}: ${err.message}`);
    }
  }

  return { success, errors };
}

// ─── Helpers ────────────────────────────────────────────────

export function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
