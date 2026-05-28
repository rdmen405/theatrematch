import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { VocalRange, ExperienceLevel, ProgramType, AuditionType, AuditionRole } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Music, ArrowLeft, Send, Loader2, CheckCircle2, AlertCircle,
  Building2, Megaphone, GraduationCap, Plus, X,
} from 'lucide-react';

const VOCAL_RANGES: VocalRange[] = [
  'Soprano', 'Mezzo-Soprano', 'Alto', 'Tenor', 'Baritone', 'Bass', 'Countertenor',
];

const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'Beginner', 'Intermediate', 'Advanced', 'Professional',
];

const PROGRAM_TYPES: ProgramType[] = [
  'Summer Stock', 'Regional Theater', 'Training Conservatory', 'Apprenticeship', 'Workshop', 'Fellowship',
];

const AUDITION_TYPES: AuditionType[] = [
  'Musical', 'Play', 'Opera', 'Commercial', 'Film/TV', 'Workshop',
];

export default function TheaterPortal() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('program');

  const [programForm, setProgramForm] = useState({
    name: '', theater: '', location: '', type: 'Workshop' as ProgramType,
    description: '', vocalRangeNeeded: [] as VocalRange[], ageMin: 18, ageMax: 35,
    experienceLevel: 'Intermediate' as ExperienceLevel, isScholarship: false,
    scholarshipDetails: '', deadline: '', startDate: '', duration: '',
    stipend: '', tuition: '', url: '', imageUrl: '',
  });

  const [auditionForm, setAuditionForm] = useState({
    showName: '', theater: '', location: '', type: 'Musical' as AuditionType,
    description: '', roles: [] as AuditionRole[], auditionDate: '',
    callbackDate: '', rehearsalStart: '', performanceDates: '',
    isPaid: false, payDetails: '', isUnion: false, unionDetails: '', url: '', imageUrl: '',
  });

  const [newRole, setNewRole] = useState<AuditionRole>({
    name: '', ageRange: { min: 18, max: 40 }, vocalRange: null, gender: 'Any', description: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  function toggleVocalRange(range: VocalRange) {
    setProgramForm((prev) => ({
      ...prev,
      vocalRangeNeeded: prev.vocalRangeNeeded.includes(range)
        ? prev.vocalRangeNeeded.filter((r) => r !== range)
        : [...prev.vocalRangeNeeded, range],
    }));
  }

  function addRole() {
    if (!newRole.name) return;
    setAuditionForm((prev) => ({ ...prev, roles: [...prev.roles, { ...newRole }] }));
    setNewRole({ name: '', ageRange: { min: 18, max: 40 }, vocalRange: null, gender: 'Any', description: '' });
  }

  function removeRole(index: number) {
    setAuditionForm((prev) => ({ ...prev, roles: prev.roles.filter((_, i) => i !== index) }));
  }

  async function handleSubmitProgram(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!programForm.name || !programForm.theater || !programForm.location || !programForm.description) {
      setError('Please fill in all required fields.'); return;
    }
    setSubmitting(true);
    try {
      const { error: insertError } = await supabase.from('theater_programs').insert({
        name: programForm.name, theater: programForm.theater, location: programForm.location,
        type: programForm.type, description: programForm.description,
        vocal_range_needed: programForm.vocalRangeNeeded, age_min: programForm.ageMin,
        age_max: programForm.ageMax, experience_level: programForm.experienceLevel,
        is_scholarship: programForm.isScholarship, scholarship_details: programForm.scholarshipDetails || null,
        deadline: programForm.deadline || new Date().toISOString().split('T')[0],
        start_date: programForm.startDate || new Date().toISOString().split('T')[0],
        duration: programForm.duration || 'Unknown', stipend: programForm.stipend || null,
        tuition: programForm.tuition || null, url: programForm.url, image_url: programForm.imageUrl,
        status: 'pending_review',
      });
      if (insertError) throw insertError;
      setSuccess('Program submitted for review! An admin will approve it shortly.');
      setProgramForm({
        name: '', theater: '', location: '', type: 'Workshop', description: '',
        vocalRangeNeeded: [], ageMin: 18, ageMax: 35, experienceLevel: 'Intermediate',
        isScholarship: false, scholarshipDetails: '', deadline: '', startDate: '',
        duration: '', stipend: '', tuition: '', url: '', imageUrl: '',
      });
    } catch (err: any) { setError(err.message || 'Failed to submit program.'); }
    setSubmitting(false);
  }

  async function handleSubmitAudition(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!auditionForm.showName || !auditionForm.theater || !auditionForm.location || !auditionForm.auditionDate) {
      setError('Please fill in show name, theater, location, and audition date.'); return;
    }
    setSubmitting(true);
    try {
      const { error: insertError } = await supabase.from('auditions').insert({
        show_name: auditionForm.showName, theater: auditionForm.theater,
        location: auditionForm.location, type: auditionForm.type,
        description: auditionForm.description, roles: auditionForm.roles,
        audition_date: auditionForm.auditionDate, callback_date: auditionForm.callbackDate || null,
        rehearsal_start: auditionForm.rehearsalStart || null,
        performance_dates: auditionForm.performanceDates || null,
        is_paid: auditionForm.isPaid, pay_details: auditionForm.payDetails || null,
        is_union: auditionForm.isUnion, union_details: auditionForm.unionDetails || null,
        url: auditionForm.url, image_url: auditionForm.imageUrl, status: 'pending_review',
      });
      if (insertError) throw insertError;
      setSuccess('Audition submitted for review! An admin will approve it shortly.');
      setAuditionForm({
        showName: '', theater: '', location: '', type: 'Musical', description: '',
        roles: [], auditionDate: '', callbackDate: '', rehearsalStart: '',
        performanceDates: '', isPaid: false, payDetails: '', isUnion: false,
        unionDetails: '', url: '', imageUrl: '',
      });
    } catch (err: any) { setError(err.message || 'Failed to submit audition.'); }
    setSubmitting(false);
  }

  return (
    <div className="min-h-screen bg-[hsl(var(--theater-dark))]">
      <header className="sticky top-0 z-50 border-b border-[hsl(var(--theater-velvet))] bg-[hsl(var(--theater-dark))]/95 backdrop-blur">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}
              className="gap-2 text-[hsl(var(--foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]/50">
              <ArrowLeft className="w-4 h-4" /> Dashboard
            </Button>
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[hsl(var(--theater-gold))]" />
              <span className="font-bold text-[hsl(var(--foreground))]">
                Theatre<span className="text-[hsl(var(--theater-gold))]">Match</span>
                <span className="text-[hsl(var(--muted-foreground))] text-sm ml-2">Theater Portal</span>
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-[hsl(var(--foreground))]">Theater Portal</h1>
          <p className="text-[hsl(var(--muted-foreground))] mt-2">
            Submit your training programs and audition listings. All submissions are reviewed before publishing.
          </p>
        </div>

        {success && (
          <div className="mb-6 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" /> {success}
          </div>
        )}
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 flex items-center gap-2">
            <AlertCircle className="w-5 h-5" /> {error}
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-[hsl(var(--theater-velvet))] border border-[hsl(var(--theater-velvet))] w-full sm:w-auto">
            <TabsTrigger value="program" className="text-[hsl(var(--foreground))] data-[state=active]:bg-[hsl(var(--theater-red))] data-[state=active]:text-white gap-2">
              <GraduationCap className="w-4 h-4" /> Submit Program
            </TabsTrigger>
            <TabsTrigger value="audition" className="text-[hsl(var(--foreground))] data-[state=active]:bg-[hsl(var(--theater-red))] data-[state=active]:text-white gap-2">
              <Megaphone className="w-4 h-4" /> Submit Audition
            </TabsTrigger>
          </TabsList>

          <TabsContent value="program" className="mt-6">
            <Card className="theater-card border-[hsl(var(--theater-gold))]/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-[hsl(var(--theater-gold))]" /> Submit a Training Program
                </CardTitle>
                <CardDescription>Fill in the details about your theater's training program, apprenticeship, workshop, or fellowship.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitProgram} className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="space-y-2"><Label>Program Name *</Label><Input value={programForm.name} onChange={(e) => setProgramForm({ ...programForm, name: e.target.value })} placeholder="e.g., Summer Mainstage Intensive" /></div>
                      <div className="space-y-2"><Label>Theater/Company *</Label><Input value={programForm.theater} onChange={(e) => setProgramForm({ ...programForm, theater: e.target.value })} placeholder="e.g., Williamstown Theatre Festival" /></div>
                      <div className="space-y-2"><Label>Location *</Label><Input value={programForm.location} onChange={(e) => setProgramForm({ ...programForm, location: e.target.value })} placeholder="e.g., Williamstown, MA" /></div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2"><Label>Program Type</Label><Select value={programForm.type} onValueChange={(v) => setProgramForm({ ...programForm, type: v as ProgramType })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{PROGRAM_TYPES.map((t) => (<SelectItem key={t} value={t}>{t}</SelectItem>))}</SelectContent></Select></div>
                        <div className="space-y-2"><Label>Experience Level</Label><Select value={programForm.experienceLevel} onValueChange={(v) => setProgramForm({ ...programForm, experienceLevel: v as ExperienceLevel })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{EXPERIENCE_LEVELS.map((l) => (<SelectItem key={l} value={l}>{l}</SelectItem>))}</SelectContent></Select></div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2"><Label>Age Min</Label><Input type="number" value={programForm.ageMin} onChange={(e) => setProgramForm({ ...programForm, ageMin: parseInt(e.target.value) || 16 })} min={8} max={70} /></div>
                        <div className="space-y-2"><Label>Age Max</Label><Input type="number" value={programForm.ageMax} onChange={(e) => setProgramForm({ ...programForm, ageMax: parseInt(e.target.value) || 40 })} min={8} max={70} /></div>
                      </div>
                      <div className="space-y-2"><Label>Vocal Ranges Needed</Label><div className="flex flex-wrap gap-2">{VOCAL_RANGES.map((range) => (<Badge key={range} variant={programForm.vocalRangeNeeded.includes(range) ? 'default' : 'outline'} className={`cursor-pointer ${programForm.vocalRangeNeeded.includes(range) ? 'bg-[hsl(var(--theater-red))] text-white hover:bg-[hsl(355,60%,28%)]' : 'text-[hsl(var(--foreground))] border-[hsl(var(--border))] hover:border-[hsl(var(--theater-red))]'}`} onClick={() => toggleVocalRange(range)}>{range}</Badge>))}</div></div>
                    </div>
                    <div className="space-y-4">
                      <div className="space-y-2"><Label>Description *</Label><Textarea value={programForm.description} onChange={(e) => setProgramForm({ ...programForm, description: e.target.value })} placeholder="Full program description..." rows={5} /></div>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2"><Label>Deadline</Label><Input type="date" value={programForm.deadline} onChange={(e) => setProgramForm({ ...programForm, deadline: e.target.value })} /></div>
                        <div className="space-y-2"><Label>Start Date</Label><Input type="date" value={programForm.startDate} onChange={(e) => setProgramForm({ ...programForm, startDate: e.target.value })} /></div>
                        <div className="space-y-2"><Label>Duration</Label><Input value={programForm.duration} onChange={(e) => setProgramForm({ ...programForm, duration: e.target.value })} placeholder="e.g., 10 weeks" /></div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2"><Label>Stipend</Label><Input value={programForm.stipend} onChange={(e) => setProgramForm({ ...programForm, stipend: e.target.value })} placeholder="e.g., $350/week" /></div>
                        <div className="space-y-2"><Label>Tuition</Label><Input value={programForm.tuition} onChange={(e) => setProgramForm({ ...programForm, tuition: e.target.value })} placeholder="e.g., $5,000" /></div>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-lg border border-[hsl(var(--border))]"><div><Label className="text-sm font-medium">Scholarship Available</Label><p className="text-xs text-[hsl(var(--muted-foreground))]">Toggle if this program offers scholarships</p></div><Switch checked={programForm.isScholarship} onCheckedChange={(v) => setProgramForm({ ...programForm, isScholarship: v })} /></div>
                      {programForm.isScholarship && (<div className="space-y-2"><Label>Scholarship Details</Label><Input value={programForm.scholarshipDetails} onChange={(e) => setProgramForm({ ...programForm, scholarshipDetails: e.target.value })} placeholder="e.g., Full scholarship — no tuition." /></div>)}
                      <div className="space-y-2"><Label>Website URL</Label><Input value={programForm.url} onChange={(e) => setProgramForm({ ...programForm, url: e.target.value })} placeholder="https://..." /></div>
                    </div>
                  </div>
                  <Button type="submit" disabled={submitting} className="w-full bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,30%)] text-[hsl(var(--primary-foreground))] gap-2">
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    {submitting ? 'Submitting...' : 'Submit Program for Review'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="audition" className="mt-6">
            <Card className="theater-card border-[hsl(var(--theater-gold))]/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-[hsl(var(--theater-gold))]" /> Submit an Audition Listing
                </CardTitle>
                <CardDescription>Post an open audition call. Include roles with age ranges and vocal requirements.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitAudition} className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="space-y-2"><Label>Show Name *</Label><Input value={auditionForm.showName} onChange={(e) => setAuditionForm({ ...auditionForm, showName: e.target.value })} placeholder="e.g., Annie" /></div>
                      <div className="space-y-2"><Label>Theater/Company *</Label><Input value={auditionForm.theater} onChange={(e) => setAuditionForm({ ...auditionForm, theater: e.target.value })} placeholder="e.g., San Diego Junior Theatre" /></div>
                      <div className="space-y-2"><Label>Location *</Label><Input value={auditionForm.location} onChange={(e) => setAuditionForm({ ...auditionForm, location: e.target.value })} placeholder="e.g., San Diego, CA" /></div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2"><Label>Production Type</Label><Select value={auditionForm.type} onValueChange={(v) => setAuditionForm({ ...auditionForm, type: v as AuditionType })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{AUDITION_TYPES.map((t) => (<SelectItem key={t} value={t}>{t}</SelectItem>))}</SelectContent></Select></div>
                        <div className="space-y-2"><Label>Audition Date *</Label><Input type="date" value={auditionForm.auditionDate} onChange={(e) => setAuditionForm({ ...auditionForm, auditionDate: e.target.value })} /></div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2"><Label>Callback Date</Label><Input type="date" value={auditionForm.callbackDate} onChange={(e) => setAuditionForm({ ...auditionForm, callbackDate: e.target.value })} /></div>
                        <div className="space-y-2"><Label>Rehearsal Start</Label><Input type="date" value={auditionForm.rehearsalStart} onChange={(e) => setAuditionForm({ ...auditionForm, rehearsalStart: e.target.value })} /></div>
                      </div>
                      <div className="space-y-2"><Label>Performance Dates</Label><Input value={auditionForm.performanceDates} onChange={(e) => setAuditionForm({ ...auditionForm, performanceDates: e.target.value })} placeholder="e.g., July 15 - August 1, 2026" /></div>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2"><Switch checked={auditionForm.isPaid} onCheckedChange={(v) => setAuditionForm({ ...auditionForm, isPaid: v })} /><Label className="text-sm">Paid</Label></div>
                        <div className="flex items-center gap-2"><Switch checked={auditionForm.isUnion} onCheckedChange={(v) => setAuditionForm({ ...auditionForm, isUnion: v })} /><Label className="text-sm">Union</Label></div>
                      </div>
                      {auditionForm.isPaid && (<div className="space-y-2"><Label>Pay Details</Label><Input value={auditionForm.payDetails} onChange={(e) => setAuditionForm({ ...auditionForm, payDetails: e.target.value })} placeholder="e.g., $300 stipend" /></div>)}
                      {auditionForm.isUnion && (<div className="space-y-2"><Label>Union Details</Label><Input value={auditionForm.unionDetails} onChange={(e) => setAuditionForm({ ...auditionForm, unionDetails: e.target.value })} placeholder="e.g., AEA LORT B" /></div>)}
                    </div>
                    <div className="space-y-4">
                      <div className="space-y-2"><Label>Description</Label><Textarea value={auditionForm.description} onChange={(e) => setAuditionForm({ ...auditionForm, description: e.target.value })} placeholder="Describe the production and what you're looking for..." rows={4} /></div>
                      <div className="space-y-2"><Label>Website URL</Label><Input value={auditionForm.url} onChange={(e) => setAuditionForm({ ...auditionForm, url: e.target.value })} placeholder="https://..." /></div>
                      <div className="space-y-3">
                        <Label>Roles</Label>
                        {auditionForm.roles.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {auditionForm.roles.map((role, i) => (
                              <Badge key={i} className="gap-1 bg-[hsl(var(--muted))] text-[hsl(var(--foreground))]">
                                {role.name} ({role.ageRange.min}-{role.ageRange.max})
                                <button onClick={() => removeRole(i)} className="ml-1 hover:text-red-400"><X className="w-3 h-3" /></button>
                              </Badge>
                            ))}
                          </div>
                        )}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <Input value={newRole.name} onChange={(e) => setNewRole({ ...newRole, name: e.target.value })} placeholder="Role name" className="col-span-2 sm:col-span-1" />
                          <Input type="number" value={newRole.ageRange.min} onChange={(e) => setNewRole({ ...newRole, ageRange: { ...newRole.ageRange, min: parseInt(e.target.value) || 8 } })} placeholder="Min age" min={5} />
                          <Input type="number" value={newRole.ageRange.max} onChange={(e) => setNewRole({ ...newRole, ageRange: { ...newRole.ageRange, max: parseInt(e.target.value) || 40 } })} placeholder="Max age" min={5} />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <Select value={newRole.vocalRange || 'none'} onValueChange={(v) => setNewRole({ ...newRole, vocalRange: v === 'none' ? null : v as VocalRange })}>
                            <SelectTrigger><SelectValue placeholder="Vocal range (optional)" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">None</SelectItem>
                              {VOCAL_RANGES.map((r) => (<SelectItem key={r} value={r}>{r}</SelectItem>))}
                            </SelectContent>
                          </Select>
                          <Select value={newRole.gender} onValueChange={(v) => setNewRole({ ...newRole, gender: v })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Any">Any Gender</SelectItem>
                              <SelectItem value="Male">Male</SelectItem>
                              <SelectItem value="Female">Female</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <Button type="button" variant="outline" size="sm" onClick={addRole} disabled={!newRole.name} className="gap-1 border-[hsl(var(--theater-gold))]/40 text-[hsl(var(--theater-gold))]">
                          <Plus className="w-3 h-3" /> Add Role
                        </Button>
                      </div>
                    </div>
                  </div>
                  <Button type="submit" disabled={submitting} className="w-full bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,30%)] text-[hsl(var(--primary-foreground))] gap-2">
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    {submitting ? 'Submitting...' : 'Submit Audition for Review'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
