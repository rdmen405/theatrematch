import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { getTheaterPrograms, getPendingPrograms, createProgram, updateProgram, deleteProgram, approveProgram, bulkCreatePrograms, getAuditions, getPendingAuditions, createAudition, updateAudition, deleteAudition, approveAudition, bulkCreateAuditions } from '@/lib/storage';
import { TheaterProgram, VocalRange, ExperienceLevel, ProgramType, Audition, AuditionRole, AuditionType } from '@/types';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Music,
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  Loader2,
  MapPin,
  Calendar,
  Clock,
  GraduationCap,
  DollarSign,
  Globe,
  Sparkles,
  CheckCircle2,
  Eye,
  AlertCircle,
  Upload,
  Download,
  FileText,
  FileSpreadsheet,
  Search,
  ListFilter,
  Bell,
  Send,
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

const EMPTY_PROGRAM: Omit<TheaterProgram, 'id'> = {
  name: '',
  theater: '',
  location: '',
  type: 'Summer Stock',
  description: '',
  vocalRangeNeeded: [],
  ageRange: { min: 18, max: 30 },
  experienceLevel: 'Intermediate',
  isScholarship: false,
  scholarshipDetails: '',
  deadline: '',
  startDate: '',
  duration: '',
  stipend: '',
  tuition: '',
  url: '',
  imageUrl: '',
};

// CSV column headers matching the template
const CSV_HEADERS = [
  'name', 'theater', 'location', 'type', 'description',
  'vocal_range_needed', 'age_min', 'age_max', 'experience_level',
  'is_scholarship', 'scholarship_details', 'deadline', 'start_date',
  'duration', 'stipend', 'tuition', 'url', 'image_url',
];

function generateCSVTemplate(): string {
  const header = CSV_HEADERS.join(',');
  const example = [
    'Summer Mainstage Intensive',
    'Williamstown Theatre Festival',
    'Williamstown, MA',
    'Summer Stock',
    '"A 10-week intensive training program for emerging actors, featuring masterclasses, rehearsals, and performances."',
    '"Soprano,Mezzo-Soprano,Tenor,Baritone"',
    '18',
    '30',
    'Intermediate',
    'true',
    'Full scholarship — no tuition. Housing provided.',
    '2026-03-15',
    '2026-06-01',
    '10 weeks',
    '$350/week',
    '',
    'https://wtfestival.org/programs',
    '',
  ].join(',');
  return `${header}\n${example}`;
}

function downloadCSV(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCSV(csv: string): { programs: Omit<TheaterProgram, 'id'>[]; errors: string[] } {
  const errors: string[] = [];
  const programs: Omit<TheaterProgram, 'id'>[] = [];

  const lines = csv.split('\n').filter((line) => line.trim());
  if (lines.length < 2) {
    errors.push('CSV must have a header row and at least one data row.');
    return { programs, errors };
  }

  // Parse header
  const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase().trim());
  const requiredHeaders = ['name', 'theater', 'location', 'type', 'description', 'deadline', 'start_date', 'duration'];
  const missingHeaders = requiredHeaders.filter((h) => !headers.includes(h));
  if (missingHeaders.length > 0) {
    errors.push(`Missing required columns: ${missingHeaders.join(', ')}`);
    return { programs, errors };
  }

  // Parse each data row
  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length === 0 || (values.length === 1 && !values[0])) continue;

    const row: Record<string, string> = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] || '';
    });

    // Validate required fields
    const rowErrors: string[] = [];
    if (!row.name) rowErrors.push('name is required');
    if (!row.theater) rowErrors.push('theater is required');
    if (!row.location) rowErrors.push('location is required');

    if (rowErrors.length > 0) {
      errors.push(`Row ${i + 1}: ${rowErrors.join(', ')}`);
      continue;
    }

    // Parse vocal ranges (comma-separated, case-insensitive)
    const vocalRangeNeeded: VocalRange[] = [];
    if (row.vocal_range_needed) {
      const rawRanges = row.vocal_range_needed.split(',').map((r) => r.trim());
      const validRanges = VOCAL_RANGES.map((r) => r.toLowerCase());
      for (const raw of rawRanges) {
        const idx = validRanges.indexOf(raw.toLowerCase());
        if (idx >= 0) {
          vocalRangeNeeded.push(VOCAL_RANGES[idx]);
        }
      }
    }

    // Validate type
    const validTypes = PROGRAM_TYPES.map((t) => t.toLowerCase());
    const typeIdx = validTypes.indexOf(row.type?.toLowerCase() || '');
    const type: ProgramType = typeIdx >= 0 ? PROGRAM_TYPES[typeIdx] : 'Workshop';

    // Validate experience level
    const validLevels = EXPERIENCE_LEVELS.map((l) => l.toLowerCase());
    const levelIdx = validLevels.indexOf(row.experience_level?.toLowerCase() || '');
    const experienceLevel: ExperienceLevel = levelIdx >= 0 ? EXPERIENCE_LEVELS[levelIdx] : 'Intermediate';

    programs.push({
      name: row.name,
      theater: row.theater,
      location: row.location,
      type,
      description: row.description || '',
      vocalRangeNeeded,
      ageRange: {
        min: parseInt(row.age_min) || 18,
        max: parseInt(row.age_max) || 35,
      },
      experienceLevel,
      isScholarship: row.is_scholarship?.toLowerCase() === 'true' || row.is_scholarship === '1',
      scholarshipDetails: row.scholarship_details || '',
      deadline: row.deadline || new Date().toISOString().split('T')[0],
      startDate: row.start_date || new Date().toISOString().split('T')[0],
      duration: row.duration || 'Unknown',
      stipend: row.stipend || '',
      tuition: row.tuition || '',
      url: row.url || '',
      imageUrl: row.image_url || '',
    });
  }

  return { programs, errors };
}

export default function Admin() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [programs, setPrograms] = useState<TheaterProgram[]>([]);
  const [pendingPrograms, setPendingPrograms] = useState<TheaterProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState<Omit<TheaterProgram, 'id'>>(EMPTY_PROGRAM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('programs');

  // Scraper state
  const [scrapeUrl, setScrapeUrl] = useState('');
  const [scraping, setScraping] = useState(false);
  const [scrapedData, setScrapedData] = useState<any>(null);
  const [scrapeError, setScrapeError] = useState('');

  // CSV import state
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ success: number; errors: string[] } | null>(null);
  const [dragOver, setDragOver] = useState(false);

  // Directory scraper state
  const [directoryUrl, setDirectoryUrl] = useState('');
  const [directoryScanning, setDirectoryScanning] = useState(false);
  const [directoryResults, setDirectoryResults] = useState<any[] | null>(null);
  const [directoryError, setDirectoryError] = useState('');
  const [directoryImporting, setDirectoryImporting] = useState(false);

  // Audition state
  const [auditions, setAuditions] = useState<Audition[]>([]);
  const [pendingAuditions, setPendingAuditions] = useState<Audition[]>([]);
  const [editingAuditionId, setEditingAuditionId] = useState<string | null>(null);
  const [isAddingAudition, setIsAddingAudition] = useState(false);
  const [auditionForm, setAuditionForm] = useState<Omit<Audition, 'id' | 'createdAt'>>({
    showName: '',
    theater: '',
    location: '',
    type: 'Musical',
    description: '',
    roles: [],
    auditionDate: '',
    callbackDate: '',
    rehearsalStart: '',
    performanceDates: '',
    isPaid: false,
    payDetails: '',
    isUnion: false,
    unionDetails: '',
    url: '',
    imageUrl: '',
    status: 'active',
  });
  const [newRole, setNewRole] = useState<AuditionRole>({
    name: '',
    ageRange: { min: 8, max: 18 },
    vocalRange: null,
    gender: 'Any',
    description: '',
  });

  useEffect(() => {
    loadPrograms();
  }, []);

  async function loadPrograms() {
    setLoading(true);
    const [active, pending, activeAuditions, pendingAuds] = await Promise.all([
      getTheaterPrograms(),
      getPendingPrograms(),
      getAuditions(),
      getPendingAuditions(),
    ]);
    setPrograms(active);
    setPendingPrograms(pending);
    setAuditions(activeAuditions);
    setPendingAuditions(pendingAuds);
    setLoading(false);
  }

  function handleDownloadTemplate() {
    const csv = generateCSVTemplate();
    downloadCSV(csv, 'theatermatch-program-template.csv');
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    // Reset so the same file can be re-uploaded
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  }

  function processFile(file: File) {
    if (!file.name.endsWith('.csv')) {
      setImportResult({ success: 0, errors: ['Please upload a .csv file.'] });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const csv = e.target?.result as string;
      const { programs: parsed, errors: parseErrors } = parseCSV(csv);

      if (parseErrors.length > 0 && parsed.length === 0) {
        setImportResult({ success: 0, errors: parseErrors });
        return;
      }

      // Show preview and ask for confirmation
      const confirmMsg = `Found ${parsed.length} program(s) to import.${parseErrors.length > 0 ? `\n\n${parseErrors.length} row(s) have errors:\n${parseErrors.slice(0, 5).join('\n')}` : ''}\n\nImport ${parsed.length} valid program(s) as pending review?`;
      if (!confirm(confirmMsg)) return;

      handleBulkImport(parsed);
    };
    reader.readAsText(file);
  }

  async function handleBulkImport(programs: Omit<TheaterProgram, 'id'>[]) {
    setImporting(true);
    setImportResult(null);

    try {
      const result = await bulkCreatePrograms(programs);
      setImportResult(result);
      await loadPrograms();
      if (result.success > 0) {
        setActiveTab('pending');
      }
    } catch (err: any) {
      setImportResult({ success: 0, errors: [err.message] });
    }

    setImporting(false);
  }

  async function handleDirectoryScan() {
    if (!directoryUrl) return;
    setDirectoryScanning(true);
    setDirectoryError('');
    setDirectoryResults(null);

    try {
      const { data, error } = await supabase.functions.invoke('scrape-directory', {
        body: { url: directoryUrl },
      });

      if (error) throw error;

      if (!data.programs || data.programs.length === 0) {
        setDirectoryError('No programs found on this page. Try a different directory URL.');
      } else {
        setDirectoryResults(data.programs);
      }
    } catch (err: any) {
      setDirectoryError(err.message || 'Failed to scan directory.');
    }

    setDirectoryScanning(false);
  }

  async function handleImportDirectoryResults() {
    if (!directoryResults || directoryResults.length === 0) return;

    setDirectoryImporting(true);
    try {
      const programs: Omit<TheaterProgram, 'id'>[] = directoryResults.map((p: any) => ({
        name: p.name || 'Untitled Program',
        theater: p.theater || 'Unknown Theater',
        location: p.location || 'Unknown Location',
        type: p.type || 'Workshop',
        description: p.description || '',
        vocalRangeNeeded: p.vocal_range_needed || [],
        ageRange: { min: p.age_min || 18, max: p.age_max || 35 },
        experienceLevel: p.experience_level || 'Intermediate',
        isScholarship: p.is_scholarship || false,
        scholarshipDetails: p.scholarship_details || '',
        deadline: p.deadline || new Date().toISOString().split('T')[0],
        startDate: p.start_date || new Date().toISOString().split('T')[0],
        duration: p.duration || 'Unknown',
        stipend: p.stipend || '',
        tuition: p.tuition || '',
        url: p.url || '',
        imageUrl: p.image_url || '',
      }));

      const result = await bulkCreatePrograms(programs);
      setImportResult(result);
      await loadPrograms();
      if (result.success > 0) {
        setActiveTab('pending');
        setDirectoryResults(null);
        setDirectoryUrl('');
      }
    } catch (err: any) {
      setDirectoryError(err.message || 'Failed to import programs.');
    }
    setDirectoryImporting(false);
  }

  const [cleaningUp, setCleaningUp] = useState(false);
  const [cleanupResult, setCleanupResult] = useState<{ deletedPrograms: number; deletedAuditions: number } | null>(null);

  async function handleCleanup() {
    setCleaningUp(true);
    setCleanupResult(null);
    try {
      const { data, error } = await supabase.functions.invoke('cleanup-expired', {});
      if (error) throw new Error(error.message);
      setCleanupResult(data);
      await loadPrograms();
    } catch (err: any) {
      console.error('Cleanup failed:', err);
    }
    setCleaningUp(false);
  }

  const [testEmail, setTestEmail] = useState('');
  const [testingAlert, setTestingAlert] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  async function handleTestAlert() {
    if (!testEmail) return;
    setTestingAlert(true);
    setTestResult(null);
    try {
      const { data, error } = await supabase.functions.invoke('send-alerts', {
        body: {
          type: 'new_program',
          entity_id: 'test-' + Date.now(),
          entity_name: 'Test Alert — Summer Training Congress',
          theater_name: 'American Conservatory Theater (A.C.T.)',
          location: 'San Francisco, CA',
          test_email: testEmail,
        },
      });
      if (error) throw new Error(error.message);
      if (data.sent > 0) {
        setTestResult(`✅ Test email sent! Check ${testEmail}. (${data.sent} sent total across all profiles.)`);
      } else if (data.test_sent) {
        setTestResult(`✅ Test email sent directly to ${testEmail}.`);
      } else {
        setTestResult(`⚠️ No emails sent. Make sure your profile has alerts enabled and alert_email set to ${testEmail}.`);
      }
    } catch (err: any) {
      setTestResult(`❌ Error: ${err.message}`);
    }
    setTestingAlert(false);
  }

  async function handleScrape() {
    if (!scrapeUrl) return;
    setScraping(true);
    setScrapeError('');
    setScrapedData(null);

    try {
      const { data, error } = await supabase.functions.invoke('scrape-program', {
        body: { url: scrapeUrl },
      });

      if (error) throw error;

      setScrapedData(data);

      setForm({
        name: data.name || '',
        theater: data.theater || '',
        location: data.location || '',
        type: data.type || 'Workshop',
        description: data.description || '',
        vocalRangeNeeded: data.vocal_range_needed || [],
        ageRange: { min: data.age_min || 18, max: data.age_max || 35 },
        experienceLevel: data.experience_level || 'Intermediate',
        isScholarship: data.is_scholarship || false,
        scholarshipDetails: data.scholarship_details || '',
        deadline: data.deadline || '',
        startDate: data.start_date || '',
        duration: data.duration || '',
        stipend: data.stipend || '',
        tuition: data.tuition || '',
        url: data.url || scrapeUrl,
        imageUrl: data.image_url || '',
      });
      setIsAdding(true);
      setEditingId(null);
    } catch (err: any) {
      setScrapeError(err.message || 'Failed to scrape. Try a different URL.');
    }

    setScraping(false);
  }

  async function handleSaveAsPending() {
    setError('');
    if (!form.name || !form.theater) {
      setError('Please fill in at least the name and theater.');
      return;
    }

    setSaving(true);
    try {
      const { error: insertError } = await supabase
        .from('theater_programs')
        .insert({
          name: form.name,
          theater: form.theater,
          location: form.location,
          type: form.type,
          description: form.description,
          vocal_range_needed: form.vocalRangeNeeded,
          age_min: form.ageRange.min,
          age_max: form.ageRange.max,
          experience_level: form.experienceLevel,
          is_scholarship: form.isScholarship,
          scholarship_details: form.scholarshipDetails || null,
          deadline: form.deadline,
          start_date: form.startDate,
          duration: form.duration,
          stipend: form.stipend || null,
          tuition: form.tuition || null,
          url: form.url,
          image_url: form.imageUrl,
          status: 'pending_review',
        });

      if (insertError) throw insertError;

      await loadPrograms();
      cancelEdit();
      setScrapedData(null);
      setScrapeUrl('');
    } catch (err: any) {
      setError(err.message || 'Failed to save.');
    }
    setSaving(false);
  }

  async function handleApprove(id: string) {
    try {
      await approveProgram(id);
      await loadPrograms();
    } catch (err: any) {
      setError(err.message || 'Failed to approve.');
    }
  }

  function startAdd() {
    setForm(EMPTY_PROGRAM);
    setEditingId(null);
    setIsAdding(true);
    setError('');
  }

  function startEdit(program: TheaterProgram) {
    setForm({
      name: program.name,
      theater: program.theater,
      location: program.location,
      type: program.type,
      description: program.description,
      vocalRangeNeeded: program.vocalRangeNeeded,
      ageRange: program.ageRange,
      experienceLevel: program.experienceLevel,
      isScholarship: program.isScholarship,
      scholarshipDetails: program.scholarshipDetails || '',
      deadline: program.deadline,
      startDate: program.startDate,
      duration: program.duration,
      stipend: program.stipend || '',
      tuition: program.tuition || '',
      url: program.url,
      imageUrl: program.imageUrl,
    });
    setEditingId(program.id);
    setIsAdding(false);
    setError('');
  }

  function cancelEdit() {
    setEditingId(null);
    setIsAdding(false);
    setForm(EMPTY_PROGRAM);
    setError('');
  }

  function toggleVocalRange(range: VocalRange) {
    setForm((prev) => ({
      ...prev,
      vocalRangeNeeded: prev.vocalRangeNeeded.includes(range)
        ? prev.vocalRangeNeeded.filter((r) => r !== range)
        : [...prev.vocalRangeNeeded, range],
    }));
  }

  async function handleSave() {
    setError('');

    if (!form.name || !form.theater || !form.location || !form.description || !form.deadline || !form.startDate || !form.duration) {
      setError('Please fill in all required fields.');
      return;
    }

    if (form.vocalRangeNeeded.length === 0) {
      setError('Please select at least one vocal range.');
      return;
    }

    setSaving(true);

    try {
      if (editingId) {
        await updateProgram(editingId, form);
      } else {
        await createProgram(form);
      }
      await loadPrograms();
      cancelEdit();
    } catch (err: any) {
      setError(err.message || 'Failed to save program.');
    }

    setSaving(false);
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this program? This cannot be undone.')) return;

    try {
      await deleteProgram(id);
      await loadPrograms();
    } catch (err: any) {
      setError(err.message || 'Failed to delete program.');
    }
  }

  // ─── Audition handlers ──────────────────────────────────────

  function startAddAudition() {
    setAuditionForm({
      showName: '',
      theater: '',
      location: '',
      type: 'Musical',
      description: '',
      roles: [],
      auditionDate: '',
      callbackDate: '',
      rehearsalStart: '',
      performanceDates: '',
      isPaid: false,
      payDetails: '',
      isUnion: false,
      unionDetails: '',
      url: '',
      imageUrl: '',
      status: 'active',
    });
    setEditingAuditionId(null);
    setIsAddingAudition(true);
    setError('');
  }

  function startEditAudition(audition: Audition) {
    setAuditionForm({
      showName: audition.showName,
      theater: audition.theater,
      location: audition.location,
      type: audition.type,
      description: audition.description,
      roles: audition.roles,
      auditionDate: audition.auditionDate,
      callbackDate: audition.callbackDate || '',
      rehearsalStart: audition.rehearsalStart || '',
      performanceDates: audition.performanceDates || '',
      isPaid: audition.isPaid,
      payDetails: audition.payDetails || '',
      isUnion: audition.isUnion,
      unionDetails: audition.unionDetails || '',
      url: audition.url,
      imageUrl: audition.imageUrl,
      status: audition.status,
    });
    setEditingAuditionId(audition.id);
    setIsAddingAudition(false);
    setError('');
  }

  function cancelAuditionEdit() {
    setEditingAuditionId(null);
    setIsAddingAudition(false);
    setError('');
  }

  function addRole() {
    if (!newRole.name) return;
    setAuditionForm((prev) => ({
      ...prev,
      roles: [...prev.roles, { ...newRole }],
    }));
    setNewRole({ name: '', ageRange: { min: 8, max: 18 }, vocalRange: null, gender: 'Any', description: '' });
  }

  function removeRole(index: number) {
    setAuditionForm((prev) => ({
      ...prev,
      roles: prev.roles.filter((_, i) => i !== index),
    }));
  }

  async function handleSaveAudition() {
    setError('');
    if (!auditionForm.showName || !auditionForm.theater || !auditionForm.location || !auditionForm.auditionDate) {
      setError('Please fill in show name, theater, location, and audition date.');
      return;
    }

    setSaving(true);
    try {
      if (editingAuditionId) {
        await updateAudition(editingAuditionId, auditionForm);
      } else {
        await createAudition(auditionForm);
      }
      await loadPrograms();
      cancelAuditionEdit();
    } catch (err: any) {
      setError(err.message || 'Failed to save audition.');
    }
    setSaving(false);
  }

  async function handleDeleteAudition(id: string) {
    if (!confirm('Are you sure you want to delete this audition? This cannot be undone.')) return;
    try {
      await deleteAudition(id);
      await loadPrograms();
    } catch (err: any) {
      setError(err.message || 'Failed to delete audition.');
    }
  }

  async function handleApproveAudition(id: string) {
    try {
      await approveAudition(id);
      await loadPrograms();
    } catch (err: any) {
      setError(err.message || 'Failed to approve audition.');
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[hsl(var(--theater-dark))] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[hsl(var(--theater-red))] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[hsl(var(--theater-dark))]">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-[hsl(var(--theater-velvet))] bg-[hsl(var(--theater-dark))]/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/dashboard')}
              className="gap-2 text-[hsl(var(--foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]/50"
            >
              <ArrowLeft className="w-4 h-4" />
              Dashboard
            </Button>
            <div className="flex items-center gap-2">
              <Music className="w-5 h-5 text-[hsl(var(--theater-red))]" />
              <span className="font-bold text-[hsl(var(--foreground))]">
                Theatre<span className="text-[hsl(var(--theater-gold))]">Match</span>
                <span className="text-[hsl(var(--muted-foreground))] text-sm ml-2">Admin</span>
              </span>
            </div>
          </div>
          <Button
            onClick={startAdd}
            className="bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,30%)] text-[hsl(var(--primary-foreground))] gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Program
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Scraper Section */}
        <Card className="theater-card border-[hsl(var(--theater-gold))]/30 mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-[hsl(var(--theater-gold))]" />
              AI Program Scraper
            </CardTitle>
            <CardDescription>
              Paste a theater program URL to auto-extract details using DeepSeek AI. Review and approve before publishing.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Input
                value={scrapeUrl}
                onChange={(e) => setScrapeUrl(e.target.value)}
                placeholder="https://www.theatercompany.org/education/summer-intensive"
                className="flex-1"
              />
              <Button
                onClick={handleScrape}
                disabled={scraping || !scrapeUrl}
                className="bg-[hsl(var(--theater-gold))] hover:bg-[hsl(42,65%,42%)] text-[hsl(0,8%,6%)] gap-2 font-semibold"
              >
                {scraping ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {scraping ? 'Scraping...' : 'Scrape'}
              </Button>
            </div>

            {scrapeError && (
              <div className="mt-3 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                {scrapeError}
              </div>
            )}

            {scrapedData && (
              <div className="mt-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                Program extracted! Confidence: {scrapedData.confidence}%. Review the form below and save.
              </div>
            )}
          </CardContent>
        </Card>

        {/* CSV Bulk Import Section */}
        <Card className="theater-card border-[hsl(var(--theater-gold))]/30 mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-[hsl(var(--theater-gold))]" />
              Bulk CSV Import
            </CardTitle>
            <CardDescription>
              Download the template, fill in your programs, and upload. All imported programs go to Pending Review.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                onClick={handleDownloadTemplate}
                variant="outline"
                className="border-[hsl(var(--theater-gold))]/40 text-[hsl(var(--theater-gold))] gap-2"
              >
                <Download className="w-4 h-4" />
                Download CSV Template
              </Button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                className="hidden"
              />

              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex-1 border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                  dragOver
                    ? 'border-[hsl(var(--theater-gold))] bg-[hsl(var(--theater-gold))]/5'
                    : 'border-[hsl(var(--border))] hover:border-[hsl(var(--theater-gold))]/50'
                }`}
              >
                {importing ? (
                  <div className="flex items-center justify-center gap-2 text-[hsl(var(--muted-foreground))]">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Importing programs...
                  </div>
                ) : (
                  <div className="text-[hsl(var(--muted-foreground))]">
                    <Upload className="w-6 h-6 mx-auto mb-2" />
                    <p className="text-sm font-medium">Drop CSV file here or click to browse</p>
                    <p className="text-xs mt-1">.csv files only</p>
                  </div>
                )}
              </div>
            </div>

            {/* Import result feedback */}
            {importResult && (
              <div className={`mt-4 p-4 rounded-lg border ${
                importResult.success > 0 && importResult.errors.length === 0
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : importResult.success > 0
                  ? 'bg-amber-500/10 border-amber-500/30'
                  : 'bg-red-500/10 border-red-500/30'
              }`}>
                <div className="flex items-center gap-2 mb-2">
                  {importResult.success > 0 ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-400" />
                  )}
                  <span className="font-medium text-[hsl(var(--foreground))]">
                    {importResult.success > 0
                      ? `Successfully imported ${importResult.success} program(s)`
                      : 'Import failed'}
                  </span>
                </div>
                {importResult.errors.length > 0 && (
                  <ScrollArea className="max-h-32">
                    <div className="space-y-1">
                      {importResult.errors.map((err, i) => (
                        <p key={i} className="text-xs text-red-400">{err}</p>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Directory Scraper Section */}
        <Card className="theater-card border-[hsl(var(--theater-gold))]/30 mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5 text-[hsl(var(--theater-gold))]" />
              Directory Scraper
            </CardTitle>
            <CardDescription>
              Paste a theater directory or listing page URL (e.g., Playbill job listings, Backstage, theater education pages). The AI will find all program links and extract details.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Input
                value={directoryUrl}
                onChange={(e) => setDirectoryUrl(e.target.value)}
                placeholder="https://www.playbill.com/job/listing or https://www.backstage.com/casting/"
                className="flex-1"
              />
              <Button
                onClick={handleDirectoryScan}
                disabled={directoryScanning || !directoryUrl}
                className="bg-[hsl(var(--theater-gold))] hover:bg-[hsl(42,65%,42%)] text-[hsl(0,8%,6%)] gap-2 font-semibold"
              >
                {directoryScanning ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ListFilter className="w-4 h-4" />
                )}
                {directoryScanning ? 'Scanning...' : 'Scan Directory'}
              </Button>
            </div>

            {directoryError && (
              <div className="mt-3 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                {directoryError}
              </div>
            )}

            {directoryResults && directoryResults.length > 0 && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span className="font-medium text-[hsl(var(--foreground))]">
                      Found {directoryResults.length} program(s)
                    </span>
                  </div>
                  <Button
                    onClick={handleImportDirectoryResults}
                    disabled={directoryImporting}
                    className="bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,30%)] text-[hsl(var(--primary-foreground))] gap-2"
                  >
                    {directoryImporting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    {directoryImporting ? 'Importing...' : `Import All ${directoryResults.length} as Pending`}
                  </Button>
                </div>
                <ScrollArea className="max-h-64">
                  <div className="space-y-2">
                    {directoryResults.map((program: any, i: number) => (
                      <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-[hsl(var(--muted))]/30 border border-[hsl(var(--border))]">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[hsl(var(--foreground))] truncate">{program.name}</p>
                          <p className="text-xs text-[hsl(var(--muted-foreground))] truncate">{program.theater} — {program.location}</p>
                        </div>
                        <Badge className="ml-2 shrink-0 text-xs bg-[hsl(var(--theater-gold))]/15 text-[hsl(var(--theater-gold))] border-[hsl(var(--theater-gold))]/30">
                          {program.confidence}%
                        </Badge>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cleanup Expired Card */}
        <Card className="theater-card border-[hsl(var(--theater-velvet))] mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-red-400" />
              Cleanup Expired Entries
            </CardTitle>
            <CardDescription>
              Delete all programs with past deadlines and auditions with past dates. This keeps the database clean automatically.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Button
                onClick={handleCleanup}
                disabled={cleaningUp}
                variant="outline"
                className="gap-2 border-red-500/40 text-red-400 hover:bg-red-500/10"
              >
                {cleaningUp ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                {cleaningUp ? 'Cleaning...' : 'Delete All Expired'}
              </Button>
              {cleanupResult && (
                <div className="text-sm text-[hsl(var(--foreground))]">
                  <span className="text-emerald-400">{cleanupResult.deletedPrograms} programs</span>
                  {' and '}
                  <span className="text-emerald-400">{cleanupResult.deletedAuditions} auditions</span>
                  {' removed.'}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Test Alerts Card */}
        <Card className="theater-card border-[hsl(var(--theater-gold))]/30 mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-[hsl(var(--theater-gold))]" />
              Test Email Alerts
            </CardTitle>
            <CardDescription>
              Send a test alert to verify Brevo is configured. Enter the email address that has alerts enabled in their profile.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3 items-start">
              <Input
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="you@example.com"
                type="email"
                className="max-w-xs"
              />
              <Button
                onClick={handleTestAlert}
                disabled={testingAlert || !testEmail}
                className="gap-2 bg-[hsl(var(--theater-gold))] hover:bg-[hsl(42,65%,42%)] text-[hsl(0,8%,6%)] font-semibold"
              >
                {testingAlert ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                {testingAlert ? 'Sending...' : 'Send Test Alert'}
              </Button>
            </div>
            {testResult && (
              <div className={`mt-3 p-3 rounded-lg text-sm ${
                testResult.startsWith('Error')
                  ? 'bg-red-500/10 border border-red-500/30 text-red-400'
                  : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
              }`}>
                {testResult}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-8">
          <TabsList className="bg-[hsl(var(--theater-velvet))] border border-[hsl(var(--theater-velvet))]">
            <TabsTrigger
              value="programs"
              className="text-[hsl(var(--foreground))] data-[state=active]:bg-[hsl(var(--theater-red))] data-[state=active]:text-white"
            >
              Active Programs ({programs.length})
            </TabsTrigger>
            <TabsTrigger
              value="pending"
              className="text-[hsl(var(--foreground))] data-[state=active]:bg-[hsl(var(--theater-red))] data-[state=active]:text-white"
            >
              Pending Review ({pendingPrograms.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="programs" className="mt-6">
        {/* Edit/Add Form */}
        {(isAdding || editingId) && (
          <Card className="theater-card border-[hsl(var(--theater-gold))]/40 mb-8">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  {editingId ? (
                    <><Pencil className="w-5 h-5 text-[hsl(var(--theater-gold))]" />Edit Program</>
                  ) : (
                    <><Plus className="w-5 h-5 text-[hsl(var(--theater-gold))]" />Add New Program</>
                  )}
                </CardTitle>
                <Button variant="ghost" size="sm" onClick={cancelEdit} className="text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]/50">
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {error && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm mb-4">{error}</div>
              )}
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2"><Label>Program Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Summer Mainstage Intensive" /></div>
                  <div className="space-y-2"><Label>Theater/Company *</Label><Input value={form.theater} onChange={(e) => setForm({ ...form, theater: e.target.value })} placeholder="e.g., Williamstown Theatre Festival" /></div>
                  <div className="space-y-2"><Label>Location *</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g., Williamstown, MA" /></div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Program Type</Label><Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as ProgramType })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{PROGRAM_TYPES.map((t) => (<SelectItem key={t} value={t}>{t}</SelectItem>))}</SelectContent></Select></div>
                    <div className="space-y-2"><Label>Experience Level</Label><Select value={form.experienceLevel} onValueChange={(v) => setForm({ ...form, experienceLevel: v as ExperienceLevel })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{EXPERIENCE_LEVELS.map((l) => (<SelectItem key={l} value={l}>{l}</SelectItem>))}</SelectContent></Select></div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Age Min</Label><Input type="number" value={form.ageRange.min} onChange={(e) => setForm({ ...form, ageRange: { ...form.ageRange, min: parseInt(e.target.value) || 16 } })} min={14} max={70} /></div>
                    <div className="space-y-2"><Label>Age Max</Label><Input type="number" value={form.ageRange.max} onChange={(e) => setForm({ ...form, ageRange: { ...form.ageRange, max: parseInt(e.target.value) || 40 } })} min={14} max={70} /></div>
                  </div>
                  <div className="space-y-2"><Label>Vocal Ranges Needed</Label><div className="flex flex-wrap gap-2">{VOCAL_RANGES.map((range) => (<Badge key={range} variant={form.vocalRangeNeeded.includes(range) ? 'default' : 'outline'} className={`cursor-pointer ${form.vocalRangeNeeded.includes(range) ? 'bg-[hsl(var(--theater-red))] text-white hover:bg-[hsl(355,60%,28%)]' : 'text-[hsl(var(--foreground))] border-[hsl(var(--border))] hover:border-[hsl(var(--theater-red))]'}`} onClick={() => toggleVocalRange(range)}>{range}</Badge>))}</div></div>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2"><Label>Description *</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Full program description..." rows={5} /></div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2"><Label>Deadline *</Label><Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></div>
                    <div className="space-y-2"><Label>Start Date *</Label><Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
                    <div className="space-y-2"><Label>Duration *</Label><Input value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} placeholder="e.g., 10 weeks" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Stipend</Label><Input value={form.stipend} onChange={(e) => setForm({ ...form, stipend: e.target.value })} placeholder="e.g., $350/week" /></div>
                    <div className="space-y-2"><Label>Tuition</Label><Input value={form.tuition} onChange={(e) => setForm({ ...form, tuition: e.target.value })} placeholder="e.g., $5,000 or leave blank if free" /></div>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg border border-[hsl(var(--border))]"><div><Label className="text-sm font-medium">Scholarship Available</Label><p className="text-xs text-[hsl(var(--muted-foreground))]">Toggle if this program offers scholarships</p></div><Switch checked={form.isScholarship} onCheckedChange={(v) => setForm({ ...form, isScholarship: v })} /></div>
                  {form.isScholarship && (<div className="space-y-2"><Label>Scholarship Details</Label><Input value={form.scholarshipDetails} onChange={(e) => setForm({ ...form, scholarshipDetails: e.target.value })} placeholder="e.g., Full scholarship — no tuition." /></div>)}
                  <div className="space-y-2"><Label>Website URL</Label><Input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://..." /></div>
                  <div className="space-y-2"><Label>Image URL</Label><Input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://images.unsplash.com/..." /></div>
                </div>
              </div>
              <div className="flex gap-3 mt-6 pt-6 border-t border-[hsl(var(--border))]">
                <Button onClick={handleSave} disabled={saving} className="bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,30%)] text-[hsl(var(--primary-foreground))] gap-2"><Save className="w-4 h-4" />{saving ? 'Saving...' : editingId ? 'Update Program' : 'Create Program'}</Button>
                {scrapedData && (
                  <Button onClick={handleSaveAsPending} disabled={saving} variant="outline" className="border-[hsl(var(--theater-gold))]/40 text-[hsl(var(--theater-gold))] gap-2"><Eye className="w-4 h-4" />Save as Pending Review</Button>
                )}
                <Button variant="outline" onClick={cancelEdit} className="border-[hsl(var(--border))] text-[hsl(var(--foreground))]">Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {programs.map((program) => (
            <Card key={program.id} className="theater-card border-[hsl(var(--theater-velvet))]">
              <CardHeader className="pb-2"><div className="flex items-start justify-between"><div className="flex-1 min-w-0"><CardTitle className="text-base truncate">{program.name}</CardTitle><CardDescription className="truncate">{program.theater}</CardDescription></div></div></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-1">
                  <Badge variant="outline" className="text-xs text-[hsl(var(--foreground))] border-[hsl(var(--border))] gap-1"><MapPin className="w-3 h-3" /> {program.location}</Badge>
                  <Badge variant="outline" className="text-xs text-[hsl(var(--foreground))] border-[hsl(var(--border))]">{program.type}</Badge>
                  <Badge variant="outline" className="text-xs text-[hsl(var(--foreground))] border-[hsl(var(--border))] gap-1"><Calendar className="w-3 h-3" /> {new Date(program.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Badge>
                </div>
                <div className="flex flex-wrap gap-1">
                  {program.isScholarship && (<Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 gap-1 text-xs"><GraduationCap className="w-3 h-3" /> Scholarship</Badge>)}
                  {program.stipend && (<Badge className="bg-[hsl(var(--theater-gold))/15] text-[hsl(var(--theater-gold))] border-[hsl(var(--theater-gold))/30] gap-1 text-xs"><DollarSign className="w-3 h-3" /> {program.stipend}</Badge>)}
                </div>
                <div className="flex gap-2 pt-2">
                  <Button variant="outline" size="sm" onClick={() => startEdit(program)} className="gap-1 border-[hsl(var(--border))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))] flex-1"><Pencil className="w-3 h-3" />Edit</Button>
                  <Button variant="outline" size="sm" onClick={() => handleDelete(program.id)} className="gap-1 border-red-500/30 text-red-400 hover:bg-red-500/10"><Trash2 className="w-3 h-3" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        {programs.length === 0 && (<Card className="theater-card text-center py-12"><CardContent><Music className="w-12 h-12 mx-auto text-[hsl(var(--muted-foreground))] mb-3" /><p className="text-[hsl(var(--muted-foreground))]">No active programs yet.</p></CardContent></Card>)}
          </TabsContent>

          <TabsContent value="pending" className="mt-6">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pendingPrograms.map((program) => (
            <Card key={program.id} className="theater-card border-[hsl(var(--theater-gold))]/30">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base truncate">{program.name}</CardTitle>
                    <CardDescription className="truncate">{program.theater}</CardDescription>
                  </div>
                  <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30 text-xs">Pending</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-1">
                  <Badge variant="outline" className="text-xs text-[hsl(var(--foreground))] border-[hsl(var(--border))] gap-1"><MapPin className="w-3 h-3" /> {program.location}</Badge>
                  <Badge variant="outline" className="text-xs text-[hsl(var(--foreground))] border-[hsl(var(--border))]">{program.type}</Badge>
                </div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] line-clamp-2">{program.description}</p>
                <div className="flex gap-2 pt-2">
                  <Button variant="outline" size="sm" onClick={() => startEdit(program)} className="gap-1 border-[hsl(var(--border))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))] flex-1"><Pencil className="w-3 h-3" />Review & Edit</Button>
                  <Button size="sm" onClick={() => handleApprove(program.id)} className="gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"><CheckCircle2 className="w-3 h-3" />Approve</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        {pendingPrograms.length === 0 && (<Card className="theater-card text-center py-12"><CardContent><Eye className="w-12 h-12 mx-auto text-[hsl(var(--muted-foreground))] mb-3" /><p className="text-[hsl(var(--muted-foreground))]">No programs pending review. Upload a CSV or scrape a program to get started.</p></CardContent></Card>)}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
