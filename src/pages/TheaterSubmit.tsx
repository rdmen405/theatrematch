import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { VocalRange, ExperienceLevel, ProgramType, AuditionType } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Send, Loader2, CheckCircle2, Building2, FileText, Mic } from 'lucide-react';

const VOCAL_RANGES: VocalRange[] = ['Soprano', 'Mezzo-Soprano', 'Alto', 'Tenor', 'Baritone', 'Bass', 'Countertenor'];
const EXPERIENCE_LEVELS: ExperienceLevel[] = ['Beginner', 'Intermediate', 'Advanced', 'Professional'];
const PROGRAM_TYPES: ProgramType[] = ['Summer Stock', 'Regional Theater', 'Training Conservatory', 'Apprenticeship', 'Workshop', 'Fellowship'];
const AUDITION_TYPES: AuditionType[] = ['Musical', 'Play', 'Opera', 'Commercial', 'Film/TV', 'Workshop'];

export default function TheaterSubmit() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('program');

  const [program, setProgram] = useState({
    name: '', theater: '', location: '', type: 'Workshop' as ProgramType,
    description: '', vocalRangeNeeded: [] as VocalRange[], ageMin: 18, ageMax: 35,
    experienceLevel: 'Intermediate' as ExperienceLevel, isScholarship: false,
    scholarshipDetails: '', deadline: '', startDate: '', duration: '',
    stipend: '', tuition: '', url: '', imageUrl: '',
  });

  const [audition, setAudition] = useState({
    showName: '', theater: '', location: '', type: 'Musical' as AuditionType,
    description: '', auditionDate: '', callbackDate: '', rehearsalStart: '',
    performanceDates: '', isPaid: false, payDetails: '', isUnion: false,
    unionDetails: '', url: '', imageUrl: '',
  });

  function toggleVocalRange(range: VocalRange) {
    setProgram((prev) => ({
      ...prev,
      vocalRangeNeeded: prev.vocalRangeNeeded.includes(range)
        ? prev.vocalRangeNeeded.filter((r) => r !== range)
        : [...prev.vocalRangeNeeded, range],
    }));
  }

  async function handleSubmitProgram(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (!program.name || !program.theater || !program.location || !program.description || !program.deadline) {
      setError('Please fill in all required fields.'); return;
    }
    setSubmitting(true);
    try {
      const { error: insertError } = await supabase.from('theater_programs').insert({
        name: program.name, theater: program.theater, location: program.location,
        type: program.type, description: program.description,
        vocal_range_needed: program.vocalRangeNeeded, age_min: program.ageMin,
        age_max: program.ageMax, experience_level: program.experienceLevel,
        is_scholarship: program.isScholarship, scholarship_details: program.scholarshipDetails || null,
        deadline: program.deadline, start_date: program.startDate, duration: program.duration,
        stipend: program.stipend || null, tuition: program.tuition || null,
        url: program.url, image_url: program.imageUrl, status: 'pending_review',
        submitted_by: user?.id, submitted_by_theater: program.theater,
      });
      if (insertError) throw insertError;
      setSubmitted(true);
    } catch (err: any) { setError(err.message || 'Failed to submit program.'); }
    setSubmitting(false);
  }

  async function handleSubmitAudition(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (!audition.showName || !audition.theater || !audition.location || !audition.auditionDate) {
      setError('Please fill in all required fields.'); return;
    }
    setSubmitting(true);
    try {
      const { error: insertError } = await supabase.from('auditions').insert({
        show_name: audition.showName, theater: audition.theater, location: audition.location,
        type: audition.type, description: audition.description, roles: [],
        audition_date: audition.auditionDate, callback_date: audition.callbackDate || null,
        rehearsal_start: audition.rehearsalStart || null, performance_dates: audition.performanceDates || null,
        is_paid: audition.isPaid, pay_details: audition.payDetails || null,
        is_union: audition.isUnion, union_details: audition.unionDetails || null,
        url: audition.url, image_url: audition.imageUrl, status: 'pending_review',
        submitted_by: user?.id, submitted_by_theater: audition.theater,
      });
      if (insertError) throw insertError;
      setSubmitted(true);
    } catch (err: any) { setError(err.message || 'Failed to submit audition.'); }
    setSubmitting(false);
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-[hsl(var(--theater-dark))] flex items-center justify-center p-4">
        <Card className="theater-card border-[hsl(var(--theater-gold))]/30 max-w-md w-full text-center">
          <CardContent className="pt-8 pb-8">
            <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-[hsl(var(--foreground))] mb-2">Submitted for Review!</h2>
            <p className="text-[hsl(var(--muted-foreground))] mb-6">
              Your {tab === 'program' ? 'program' : 'audition'} has been submitted and is pending review.
              TheatreMatch admins will review it and publish it to actors soon.
            </p>
            <div className="flex gap-3 justify-center">
              <Button onClick={() => { setSubmitted(false); setTab('program'); }} variant="outline" className="border-[hsl(var(--border))] text-[hsl(var(--foreground))]">Submit Another</Button>
              <Button onClick={() => navigate('/dashboard')} className="bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,30%)] text-[hsl(var(--primary-foreground))]">Back to Dashboard</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[hsl(var(--theater-dark))]">
      <header className="sticky top-0 z-50 border-b border-[hsl(var(--theater-velvet))] bg-[hsl(var(--theater-dark))]/95 backdrop-blur">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')} className="gap-2 text-[hsl(var(--foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]/50"><ArrowLeft className="w-4 h-4" />Dashboard</Button>
            <div className="flex items-center gap-2"><Building2 className="w-5 h-5 text-[hsl(var(--theater-gold))]" /><span className="font-bold text-[hsl(var(--foreground))]">Submit Listing</span></div>
          </div>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[hsl(var(--foreground))]">Submit Your Program or Audition</h1>
          <p className="text-[hsl(var(--muted-foreground))] mt-2">All submissions are reviewed before being published to actors.</p>
        </div>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-[hsl(var(--theater-velvet))] border border-[hsl(var(--theater-velvet))] w-full max-w-xs mx-auto mb-8">
            <TabsTrigger value="program" className="flex-1 text-[hsl(var(--foreground))] data-[state=active]:bg-[hsl(var(--theater-red))] data-[state=active]:text-white"><FileText className="w-4 h-4 mr-2" />Program</TabsTrigger>
            <TabsTrigger value="audition" className="flex-1 text-[hsl(var(--foreground))] data-[state=active]:bg-[hsl(var(--theater-red))] data-[state=active]:text-white"><Mic className="w-4 h-4 mr-2" />Audition</TabsTrigger>
          </TabsList>
          <TabsContent value="program">
            <Card className="theater-card border-[hsl(var(--theater-gold))]/30">
              <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="w-5 h-5 text-[hsl(var(--theater-gold))]" />Submit Training Program</CardTitle><CardDescription>Apprenticeships, summer stocks, conservatories, workshops, and fellowships.</CardDescription></CardHeader>
              <CardContent>
                {error && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm mb-4">{error}</div>}
                <form onSubmit={handleSubmitProgram} className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="space-y-2"><Label>Program Name *</Label><Input value={program.name} onChange={(e) => setProgram({ ...program, name: e.target.value })} placeholder="e.g., Summer Mainstage Intensive" /></div>
                      <div className="space-y-2"><Label>Theater/Company *</Label><Input value={program.theater} onChange={(e) => setProgram({ ...program, theater: e.target.value })} placeholder="Your theater name" /></div>
                      <div className="space-y-2"><Label>Location *</Label><Input value={program.location} onChange={(e) => setProgram({ ...program, location: e.target.value })} placeholder="e.g., Chicago, IL" /></div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2"><Label>Program Type</Label><Select value={program.type} onValueChange={(v) => setProgram({ ...program, type: v as ProgramType })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{PROGRAM_TYPES.map((t) => (<SelectItem key={t} value={t}>{t}</SelectItem>))}</SelectContent></Select></div>
                        <div className="space-y-2"><Label>Experience Level</Label><Select value={program.experienceLevel} onValueChange={(v) => setProgram({ ...program, experienceLevel: v as ExperienceLevel })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{EXPERIENCE_LEVELS.map((l) => (<SelectItem key={l} value={l}>{l}</SelectItem>))}</SelectContent></Select></div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2"><Label>Age Min</Label><Input type="number" value={program.ageMin} onChange={(e) => setProgram({ ...program, ageMin: parseInt(e.target.value) || 16 })} min={8} max={70} /></div>
                        <div className="space-y-2"><Label>Age Max</Label><Input type="number" value={program.ageMax} onChange={(e) => setProgram({ ...program, ageMax: parseInt(e.target.value) || 40 })} min={8} max={70} /></div>
                      </div>
                      <div className="space-y-2"><Label>Vocal Ranges Needed</Label><div className="flex flex-wrap gap-2">{VOCAL_RANGES.map((range) => (<Badge key={range} variant={program.vocalRangeNeeded.includes(range) ? 'default' : 'outline'} className={`cursor-pointer ${program.vocalRangeNeeded.includes(range) ? 'bg-[hsl(var(--theater-red))] text-white hover:bg-[hsl(355,60%,28%)]' : 'text-[hsl(var(--foreground))] border-[hsl(var(--border))] hover:border-[hsl(var(--theater-red))]'}`} onClick={() => toggleVocalRange(range)}>{range}</Badge>))}</div></div>
                    </div>
                    <div className="space-y-4">
                      <div className="space-y-2"><Label>Description *</Label><Textarea value={program.description} onChange={(e) => setProgram({ ...program, description: e.target.value })} placeholder="Full program description..." rows={5} /></div>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2"><Label>Deadline *</Label><Input type="date" value={program.deadline} onChange={(e) => setProgram({ ...program, deadline: e.target.value })} /></div>
                        <div className="space-y-2"><Label>Start Date</Label><Input type="date" value={program.startDate} onChange={(e) => setProgram({ ...program, startDate: e.target.value })} /></div>
                        <div className="space-y-2"><Label>Duration</Label><Input value={program.duration} onChange={(e) => setProgram({ ...program, duration: e.target.value })} placeholder="e.g., 10 weeks" /></div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2"><Label>Stipend</Label><Input value={program.stipend} onChange={(e) => setProgram({ ...program, stipend: e.target.value })} placeholder="e.g., $350/week" /></div>
                        <div className="space-y-2"><Label>Tuition</Label><Input value={program.tuition} onChange={(e) => setProgram({ ...program, tuition: e.target.value })} placeholder="e.g., $5,000" /></div>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-lg border border-[hsl(var(--border))]"><div><Label className="text-sm font-medium">Scholarship Available</Label></div><Switch checked={program.isScholarship} onCheckedChange={(v) => setProgram({ ...program, isScholarship: v })} /></div>
                      {program.isScholarship && (<div className="space-y-2"><Label>Scholarship Details</Label><Input value={program.scholarshipDetails} onChange={(e) => setProgram({ ...program, scholarshipDetails: e.target.value })} placeholder="Describe scholarship/financial aid..." /></div>)}
                      <div className="space-y-2"><Label>Website URL</Label><Input value={program.url} onChange={(e) => setProgram({ ...program, url: e.target.value })} placeholder="https://..." /></div>
                    </div>
                  </div>
                  <Button type="submit" disabled={submitting} className="w-full bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,30%)] text-[hsl(var(--primary-foreground))] gap-2">{submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}{submitting ? 'Submitting...' : 'Submit Program for Review'}</Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="audition">
            <Card className="theater-card border-[hsl(var(--theater-gold))]/30">
              <CardHeader><CardTitle className="flex items-center gap-2"><Mic className="w-5 h-5 text-[hsl(var(--theater-gold))]" />Submit Audition Listing</CardTitle><CardDescription>Open casting calls for musicals, plays, operas, and more.</CardDescription></CardHeader>
              <CardContent>
                {error && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm mb-4">{error}</div>}
                <form onSubmit={handleSubmitAudition} className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="space-y-2"><Label>Show Name *</Label><Input value={audition.showName} onChange={(e) => setAudition({ ...audition, showName: e.target.value })} placeholder="e.g., Into the Woods" /></div>
                      <div className="space-y-2"><Label>Theater/Company *</Label><Input value={audition.theater} onChange={(e) => setAudition({ ...audition, theater: e.target.value })} placeholder="Your theater name" /></div>
                      <div className="space-y-2"><Label>Location *</Label><Input value={audition.location} onChange={(e) => setAudition({ ...audition, location: e.target.value })} placeholder="e.g., Los Angeles, CA" /></div>
                      <div className="space-y-2"><Label>Production Type</Label><Select value={audition.type} onValueChange={(v) => setAudition({ ...audition, type: v as AuditionType })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{AUDITION_TYPES.map((t) => (<SelectItem key={t} value={t}>{t}</SelectItem>))}</SelectContent></Select></div>
                      <div className="space-y-2"><Label>Audition Date *</Label><Input type="date" value={audition.auditionDate} onChange={(e) => setAudition({ ...audition, auditionDate: e.target.value })} /></div>
                      <div className="space-y-2"><Label>Callback Date</Label><Input type="date" value={audition.callbackDate} onChange={(e) => setAudition({ ...audition, callbackDate: e.target.value })} /></div>
                    </div>
                    <div className="space-y-4">
                      <div className="space-y-2"><Label>Description</Label><Textarea value={audition.description} onChange={(e) => setAudition({ ...audition, description: e.target.value })} placeholder="Describe the production, what to prepare..." rows={4} /></div>
                      <div className="space-y-2"><Label>Rehearsal Start</Label><Input type="date" value={audition.rehearsalStart} onChange={(e) => setAudition({ ...audition, rehearsalStart: e.target.value })} /></div>
                      <div className="space-y-2"><Label>Performance Dates</Label><Input value={audition.performanceDates} onChange={(e) => setAudition({ ...audition, performanceDates: e.target.value })} placeholder="e.g., July 15 - August 10, 2026" /></div>
                      <div className="flex items-center justify-between p-3 rounded-lg border border-[hsl(var(--border))]"><div><Label className="text-sm font-medium">Paid</Label></div><Switch checked={audition.isPaid} onCheckedChange={(v) => setAudition({ ...audition, isPaid: v })} /></div>
                      {audition.isPaid && (<div className="space-y-2"><Label>Pay Details</Label><Input value={audition.payDetails} onChange={(e) => setAudition({ ...audition, payDetails: e.target.value })} placeholder="e.g., $400/week stipend" /></div>)}
                      <div className="flex items-center justify-between p-3 rounded-lg border border-[hsl(var(--border))]"><div><Label className="text-sm font-medium">Union</Label></div><Switch checked={audition.isUnion} onCheckedChange={(v) => setAudition({ ...audition, isUnion: v })} /></div>
                      {audition.isUnion && (<div className="space-y-2"><Label>Union Details</Label><Input value={audition.unionDetails} onChange={(e) => setAudition({ ...audition, unionDetails: e.target.value })} placeholder="e.g., AEA LORT B" /></div>)}
                      <div className="space-y-2"><Label>Website / Audition Notice URL</Label><Input value={audition.url} onChange={(e) => setAudition({ ...audition, url: e.target.value })} placeholder="https://..." /></div>
                    </div>
                  </div>
                  <Button type="submit" disabled={submitting} className="w-full bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,30%)] text-[hsl(var(--primary-foreground))] gap-2">{submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}{submitting ? 'Submitting...' : 'Submit Audition for Review'}</Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
