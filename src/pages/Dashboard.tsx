import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { getProfileByUserId, getTheaterPrograms, getNotificationsByUserId, getAuditions, saveProfile } from '@/lib/storage';
import { getAllMatches, getHighMatches } from '@/lib/matchingEngine';
import { scanProgram, getFreePrograms } from '@/lib/scholarshipScanner';
import { notificationService } from '@/lib/notificationService';
import LegalDisclaimer from '@/components/LegalDisclaimer';
import { MatchResult, TheaterProgram, ActorProfile, Notification, Audition, AuditionRole } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Music,
  LogOut,
  User,
  Star,
  MapPin,
  Mic,
  Trophy,
  Bell,
  GraduationCap,
  DollarSign,
  Calendar,
  Clock,
  Sparkles,
  Filter,
  CheckCircle2,
  XCircle,
  Send,
  Loader2,
  Shield,
  Building2,
  Menu,
  X,
} from 'lucide-react';

function MatchCard({ match, onNotify }: { match: MatchResult; onNotify?: () => void }) {
  const { program, score, breakdown, isHighMatch } = match;
  const scanResult = scanProgram(program);

  const scoreColor =
    score >= 85 ? 'text-emerald-400' :
    score >= 70 ? 'text-[hsl(var(--theater-gold))]' :
    score >= 50 ? 'text-amber-400' :
    'text-red-400';

  const scoreBg =
    score >= 85 ? 'bg-emerald-500/10 border-emerald-500/30' :
    score >= 70 ? 'bg-[hsl(var(--theater-gold))/10] border-[hsl(var(--theater-gold))/30]' :
    score >= 50 ? 'bg-amber-500/10 border-amber-500/30' :
    'bg-red-500/10 border-red-500/30';

  return (
    <Card className={`theater-card border transition-all duration-300 ${isHighMatch ? 'theater-glow border-[hsl(var(--theater-red))]/40' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg leading-tight truncate">{program.name}</CardTitle>
            <CardDescription className="mt-1">{program.theater}</CardDescription>
          </div>
          <div className={`flex-shrink-0 flex flex-col items-center px-3 py-2 rounded-xl border ${scoreBg}`}>
            <span className={`text-2xl font-bold ${scoreColor}`}>{score}</span>
            <span className="text-xs text-[hsl(var(--muted-foreground))]">match</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className="gap-1 text-[hsl(var(--foreground))] border-[hsl(var(--border))]">
            <MapPin className="w-3 h-3" /> {program.location}
          </Badge>
          <Badge variant="outline" className="gap-1 text-[hsl(var(--foreground))] border-[hsl(var(--border))]">
            <Mic className="w-3 h-3" /> {program.vocalRangeNeeded.join(', ')}
          </Badge>
          <Badge variant="outline" className="gap-1 text-[hsl(var(--foreground))] border-[hsl(var(--border))]">
            <Calendar className="w-3 h-3" /> Due {new Date(program.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </Badge>
          <Badge variant="outline" className="gap-1 text-[hsl(var(--foreground))] border-[hsl(var(--border))]">
            <Clock className="w-3 h-3" /> {program.duration}
          </Badge>
        </div>

        <p className="text-sm text-[hsl(var(--foreground))] line-clamp-3 opacity-80">{program.description}</p>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[hsl(var(--muted-foreground))]">
            <span>Match Breakdown</span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            <div className="text-center">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Voice</div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-[hsl(var(--theater-red))] rounded-full" style={{ width: `${breakdown.vocalRangeScore}%` }} />
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Age</div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-[hsl(var(--theater-gold))] rounded-full" style={{ width: `${breakdown.ageScore}%` }} />
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Location</div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full" style={{ width: `${breakdown.locationScore}%` }} />
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Exp</div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-purple-500 rounded-full" style={{ width: `${breakdown.experienceScore}%` }} />
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">$</div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${breakdown.scholarshipBonus}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          {scanResult.isScholarship && (
            <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 gap-1">
              <GraduationCap className="w-3 h-3" />
              {scanResult.summary}
            </Badge>
          )}
          {program.stipend && (
            <Badge className="bg-[hsl(var(--theater-gold))/15] text-[hsl(var(--theater-gold))] border-[hsl(var(--theater-gold))/30] gap-1">
              <DollarSign className="w-3 h-3" />
              {program.stipend}
            </Badge>
          )}
        </div>

        {isHighMatch && onNotify && (
          <Button
            variant="outline"
            size="sm"
            className="w-full gap-2 border-[hsl(var(--theater-red))]/50 text-[hsl(var(--primary-foreground))] bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,28%)]"
            onClick={onNotify}
          >
            <Bell className="w-4 h-4" />
            Send Me Alert
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function AuditionCard({ audition }: { audition: Audition }) {
  const kidRoles = audition.roles.filter((r) => r.ageRange.max <= 18);
  const adultRoles = audition.roles.filter((r) => r.ageRange.min >= 18);
  const hasKids = kidRoles.length > 0;
  const hasAdults = adultRoles.length > 0;

  return (
    <Card className="theater-card border-[hsl(var(--theater-velvet))]">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg leading-tight truncate">{audition.showName}</CardTitle>
            <CardDescription className="mt-1">{audition.theater}</CardDescription>
          </div>
          <Badge className="shrink-0 bg-[hsl(var(--theater-red))]/15 text-[hsl(var(--theater-red))] border-[hsl(var(--theater-red))]/30">
            {audition.type}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className="gap-1 text-[hsl(var(--foreground))] border-[hsl(var(--border))]">
            <MapPin className="w-3 h-3" /> {audition.location}
          </Badge>
          <Badge variant="outline" className="gap-1 text-[hsl(var(--foreground))] border-[hsl(var(--border))]">
            <Calendar className="w-3 h-3" /> {new Date(audition.auditionDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </Badge>
          {audition.isPaid && (
            <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 gap-1">
              <DollarSign className="w-3 h-3" /> Paid
            </Badge>
          )}
          {audition.isUnion && (
            <Badge variant="outline" className="text-amber-400 border-amber-500/30">Union</Badge>
          )}
        </div>

        <p className="text-sm text-[hsl(var(--foreground))] line-clamp-2 opacity-80">{audition.description}</p>

        {/* Roles */}
        <div className="space-y-2">
          {hasKids && (
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Badge className="bg-pink-500/15 text-pink-400 border-pink-500/30 text-xs">Kids 8-18</Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {kidRoles.map((role, i) => (
                  <Badge key={i} variant="outline" className="text-xs text-[hsl(var(--foreground))] border-[hsl(var(--border))]">
                    {role.name} {role.ageRange.min}-{role.ageRange.max}
                    {role.vocalRange && <span className="text-[hsl(var(--theater-red))] ml-1">• {role.vocalRange}</span>}
                  </Badge>
                ))}
              </div>
            </div>
          )}
          {hasAdults && (
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Badge className="bg-blue-500/15 text-blue-400 border-blue-500/30 text-xs">Adults 18+</Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {adultRoles.map((role, i) => (
                  <Badge key={i} variant="outline" className="text-xs text-[hsl(var(--foreground))] border-[hsl(var(--border))]">
                    {role.name} {role.ageRange.min}-{role.ageRange.max}
                    {role.vocalRange && <span className="text-[hsl(var(--theater-red))] ml-1">• {role.vocalRange}</span>}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {audition.payDetails && (
          <p className="text-xs text-[hsl(var(--muted-foreground))]">{audition.payDetails}</p>
        )}

        {audition.url && (
          <a
            href={audition.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-[hsl(var(--theater-gold))] hover:underline"
          >
            View Audition Notice →
          </a>
        )}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all');
  const [notifySent, setNotifySent] = useState<Set<string>>(new Set());
  const [showFreeOnly, setShowFreeOnly] = useState(false);
  const [profile, setProfile] = useState<ActorProfile | null>(null);
  const [programs, setPrograms] = useState<TheaterProgram[]>([]);
  const [auditions, setAuditions] = useState<Audition[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [mainTab, setMainTab] = useState('programs');
  const [alertEmail, setAlertEmail] = useState('');
  const [alertMinScore, setAlertMinScore] = useState(70);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (profile) {
      setAlertEmail(profile.alertEmail || '');
      setAlertMinScore(profile.alertMinScore || 70);
    }
  }, [profile]);

  async function handleUpdateAlertPrefs(updates: Partial<ActorProfile>) {
    if (!profile) return;
    const updated = { ...profile, ...updates };
    setProfile(updated);
    try {
      await saveProfile(updated);
    } catch (err) {
      console.error('Failed to save alert preferences:', err);
    }
  }

  useEffect(() => {
    if (!user) return;

    async function loadData() {
      setLoading(true);
      const [profileData, programsData, auditionsData, notifsData] = await Promise.all([
        getProfileByUserId(user!.id),
        getTheaterPrograms(),
        getAuditions(),
        getNotificationsByUserId(user!.id),
      ]);
      setProfile(profileData);
      setPrograms(programsData);
      setAuditions(auditionsData);
      setNotifications(notifsData);
      setLoading(false);
    }

    loadData();
  }, [user]);

  const allMatches = useMemo(() => {
    if (!profile || programs.length === 0) return [];
    return getAllMatches(profile, programs);
  }, [profile, programs]);

  const highMatches = useMemo(() => {
    if (!profile || programs.length === 0) return [];
    return getHighMatches(profile, programs);
  }, [profile, programs]);

  const freePrograms = useMemo(() => {
    return getFreePrograms(programs);
  }, [programs]);

  const displayedMatches = useMemo(() => {
    let matches = activeTab === 'high' ? highMatches : allMatches;
    if (showFreeOnly) {
      const freeIds = new Set(freePrograms.map((r) => r.program.id));
      matches = matches.filter((m) => freeIds.has(m.program.id));
    }
    return matches;
  }, [activeTab, allMatches, highMatches, showFreeOnly, freePrograms]);

  const handleNotify = async (match: MatchResult) => {
    if (!user || !profile) return;
    await notificationService.notifyHighMatch(
      user.id,
      user.email || '',
      null,
      match
    );
    setNotifySent((prev) => new Set(prev).add(match.program.id));
    const updated = await getNotificationsByUserId(user.id);
    setNotifications(updated);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[hsl(var(--theater-dark))] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-[hsl(var(--theater-red))] animate-spin mx-auto mb-4" />
          <p className="text-[hsl(var(--foreground))]">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[hsl(var(--theater-dark))] flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center border-[hsl(var(--theater-velvet))]">
          <CardHeader>
            <User className="w-12 h-12 mx-auto text-[hsl(var(--theater-gold))] mb-2" />
            <CardTitle>No Profile Yet</CardTitle>
            <CardDescription>Create your actor profile to start matching with theater programs.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => navigate('/profile/create')}
              className="bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,30%)] text-[hsl(var(--primary-foreground))] gap-2"
            >
              <Sparkles className="w-4 h-4" />
              Create Profile
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[hsl(var(--theater-dark))]">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-[hsl(var(--theater-velvet))] bg-[hsl(var(--theater-dark))]/95 backdrop-blur supports-[backdrop-filter]:bg-[hsl(var(--theater-dark))]/80">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[hsl(var(--theater-red))]">
              <Music className="w-5 h-5 text-[hsl(var(--primary-foreground))]" />
            </div>
            <div>
              <span className="font-bold text-[hsl(var(--foreground))] text-lg">
                Theatre<span className="text-[hsl(var(--theater-gold))]">Match</span>
              </span>
            </div>
          </div>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/theater-portal')}
              className="gap-2 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]/50"
            >
              <Building2 className="w-4 h-4" />
              Theater Portal
            </Button>
            {isAdmin && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/admin')}
                className="gap-2 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]/50"
              >
                Admin
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/profile/edit')}
              className="gap-2 text-[hsl(var(--foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]/50"
            >
              <User className="w-4 h-4" />
              {profile.name}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              className="gap-2 text-[hsl(var(--muted-foreground))] hover:text-red-400 hover:bg-red-500/10"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]/50 transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[hsl(var(--theater-velvet))] bg-[hsl(var(--theater-dark))] px-4 py-3 space-y-1 animate-in slide-in-from-top-2">
            <button
              onClick={() => { navigate('/theater-portal'); setMobileMenuOpen(false); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]/50 transition-colors"
            >
              <Building2 className="w-4 h-4" />
              Theater Portal
            </button>
            {isAdmin && (
              <button
                onClick={() => { navigate('/admin'); setMobileMenuOpen(false); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]/50 transition-colors"
              >
                <Shield className="w-4 h-4" />
                Admin
              </button>
            )}
            <button
              onClick={() => { navigate('/profile/edit'); setMobileMenuOpen(false); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]/50 transition-colors"
            >
              <User className="w-4 h-4" />
              {profile.name}
            </button>
            <button
              onClick={() => { logout(); setMobileMenuOpen(false); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="theater-card border-[hsl(var(--theater-velvet))]">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[hsl(var(--theater-red))]/10 flex items-center justify-center">
                <Trophy className="w-5 h-5 text-[hsl(var(--theater-red))]" />
              </div>
              <div>
                <div className="text-2xl font-bold text-[hsl(var(--foreground))]">{allMatches.length}</div>
                <div className="text-xs text-[hsl(var(--muted-foreground))]">Total Programs</div>
              </div>
            </CardContent>
          </Card>

          <Card className="theater-card border-[hsl(var(--theater-velvet))]">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <Star className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-emerald-400">{highMatches.length}</div>
                <div className="text-xs text-[hsl(var(--muted-foreground))]">High Matches</div>
              </div>
            </CardContent>
          </Card>

          <Card className="theater-card border-[hsl(var(--theater-velvet))]">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[hsl(var(--theater-gold))]/10 flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-[hsl(var(--theater-gold))]" />
              </div>
              <div>
                <div className="text-2xl font-bold text-[hsl(var(--theater-gold))]">{freePrograms.length}</div>
                <div className="text-xs text-[hsl(var(--muted-foreground))]">Free/Scholarship</div>
              </div>
            </CardContent>
          </Card>

          <Card className="theater-card border-[hsl(var(--theater-velvet))]">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Bell className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-blue-400">{notifications.length}</div>
                <div className="text-xs text-[hsl(var(--muted-foreground))]">Alerts Sent</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Profile Summary */}
        <Card className="theater-card border-[hsl(var(--theater-velvet))] mb-8">
          <CardContent className="p-4 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-[hsl(var(--theater-gold))]" />
              <span className="text-[hsl(var(--foreground))] font-medium">{profile.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-[hsl(var(--theater-gold))]" />
              <span className="text-[hsl(var(--foreground))]">Age {profile.age}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mic className="w-4 h-4 text-[hsl(var(--theater-red))]" />
              <span className="text-[hsl(var(--foreground))]">{profile.vocalRange}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[hsl(var(--theater-red))]" />
              <span className="text-[hsl(var(--foreground))]">{profile.location}</span>
            </div>
            <Badge variant="outline" className="text-[hsl(var(--foreground))] border-[hsl(var(--border))]">{profile.experienceLevel}</Badge>
            {profile.isMinor && (
              <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30 gap-1">
                <Shield className="w-3 h-3" />
                Minor — Parental Consent
              </Badge>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/profile/edit')}
              className="ml-auto text-[hsl(var(--theater-gold))] hover:text-[hsl(42,55%,45%)] hover:bg-[hsl(var(--muted))]/50"
            >
              Edit Profile
            </Button>
          </CardContent>
        </Card>

        {/* Alert Preferences */}
        <Card className="theater-card border-[hsl(var(--theater-gold))]/20 mb-8">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Bell className="w-5 h-5 text-[hsl(var(--theater-gold))]" />
              Alert Preferences
            </CardTitle>
            <CardDescription>
              Get notified when new programs or auditions match your profile.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {profile ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-medium">Enable Alerts</Label>
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">Receive email notifications for new matches</p>
                  </div>
                  <Switch
                    checked={profile.alertsEnabled}
                    onCheckedChange={(v) => handleUpdateAlertPrefs({ alertsEnabled: v })}
                  />
                </div>

                {profile.alertsEnabled && (
                  <>
                    <div className="border-t border-[hsl(var(--border))] pt-4 space-y-3">
                      <div className="space-y-2">
                        <Label className="text-sm">Email for Alerts</Label>
                        <Input
                          value={profile.alertEmail || ''}
                          onChange={(e) => setAlertEmail(e.target.value)}
                          onBlur={() => handleUpdateAlertPrefs({ alertEmail: alertEmail })}
                          placeholder="you@example.com"
                          type="email"
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm font-medium">Program Alerts</Label>
                          <p className="text-xs text-[hsl(var(--muted-foreground))]">New training programs</p>
                        </div>
                        <Switch
                          checked={profile.alertForPrograms}
                          onCheckedChange={(v) => handleUpdateAlertPrefs({ alertForPrograms: v })}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-sm font-medium">Audition Alerts</Label>
                          <p className="text-xs text-[hsl(var(--muted-foreground))]">New audition listings</p>
                        </div>
                        <Switch
                          checked={profile.alertForAuditions}
                          onCheckedChange={(v) => handleUpdateAlertPrefs({ alertForAuditions: v })}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm">Minimum Match Score (%)</Label>
                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min="50"
                            max="95"
                            step="5"
                            value={profile.alertMinScore}
                            onChange={(e) => setAlertMinScore(parseInt(e.target.value))}
                            onMouseUp={() => handleUpdateAlertPrefs({ alertMinScore: alertMinScore })}
                            onTouchEnd={() => handleUpdateAlertPrefs({ alertMinScore: alertMinScore })}
                            className="flex-1 accent-[hsl(var(--theater-red))]"
                          />
                          <span className="text-sm font-bold text-[hsl(var(--theater-gold))] w-10 text-right">{profile.alertMinScore}%</span>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <p className="text-sm text-[hsl(var(--muted-foreground))]">Create a profile to enable alerts.</p>
            )}
          </CardContent>
        </Card>

        {/* Main Tab Switcher: Programs | Auditions */}
        <Tabs value={mainTab} onValueChange={setMainTab} className="mb-8">
          <TabsList className="bg-[hsl(var(--theater-velvet))] border border-[hsl(var(--theater-velvet))]">
            <TabsTrigger
              value="programs"
              className="text-[hsl(var(--foreground))] data-[state=active]:bg-[hsl(var(--theater-red))] data-[state=active]:text-white"
            >
              Training Programs ({programs.length})
            </TabsTrigger>
            <TabsTrigger
              value="auditions"
              className="text-[hsl(var(--foreground))] data-[state=active]:bg-[hsl(var(--theater-red))] data-[state=active]:text-white"
            >
              Auditions ({auditions.length})
            </TabsTrigger>
          </TabsList>

          {/* Programs Tab Content */}
          <TabsContent value="programs" className="mt-6">
            {/* Matches Section */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-[hsl(var(--foreground))] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[hsl(var(--theater-gold))]" />
                  Your Matches
                </h2>
                <p className="text-[hsl(var(--muted-foreground))] text-sm mt-1">
                  Programs ranked by match score based on your profile
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant={showFreeOnly ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setShowFreeOnly(!showFreeOnly)}
                  className={`gap-2 ${
                    showFreeOnly
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'border-[hsl(var(--border))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]'
                  }`}
                >
                  <Filter className="w-4 h-4" />
                  Free Only
                </Button>
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-8">
              <TabsList className="bg-[hsl(var(--theater-velvet))] border border-[hsl(var(--theater-velvet))]">
                <TabsTrigger
                  value="all"
                  className="text-[hsl(var(--foreground))] data-[state=active]:bg-[hsl(var(--theater-red))] data-[state=active]:text-white"
                >
                  All Matches ({allMatches.length})
                </TabsTrigger>
                <TabsTrigger
                  value="high"
                  className="text-[hsl(var(--foreground))] data-[state=active]:bg-[hsl(var(--theater-red))] data-[state=active]:text-white"
                >
                  High Matches ({highMatches.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="mt-6">
                {displayedMatches.length === 0 ? (
                  <Card className="theater-card text-center py-12">
                    <CardContent>
                      <Filter className="w-12 h-12 mx-auto text-[hsl(var(--muted-foreground))] mb-3" />
                      <p className="text-[hsl(var(--muted-foreground))]">No programs match the current filter.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {displayedMatches.map((match) => (
                      <MatchCard
                        key={match.program.id}
                        match={match}
                        onNotify={
                          match.isHighMatch && !notifySent.has(match.program.id)
                            ? () => handleNotify(match)
                            : undefined
                        }
                      />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="high" className="mt-6">
                {displayedMatches.length === 0 ? (
                  <Card className="theater-card text-center py-12">
                    <CardContent>
                      <Trophy className="w-12 h-12 mx-auto text-[hsl(var(--muted-foreground))] mb-3" />
                      <p className="text-[hsl(var(--muted-foreground))]">No high matches with the current filter.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {displayedMatches.map((match) => (
                      <MatchCard
                        key={match.program.id}
                        match={match}
                        onNotify={
                          !notifySent.has(match.program.id)
                            ? () => handleNotify(match)
                            : undefined
                        }
                      />
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </TabsContent>

          {/* Auditions Tab Content */}
          <TabsContent value="auditions" className="mt-6">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-[hsl(var(--foreground))] flex items-center gap-2">
                <Mic className="w-5 h-5 text-[hsl(var(--theater-red))]" />
                Upcoming Auditions
              </h2>
              <p className="text-[hsl(var(--muted-foreground))] text-sm mt-1">
                Browse open audition calls. Kids roles (8-18) and adult roles (18+) are labeled separately.
              </p>
            </div>

            {auditions.length === 0 ? (
              <Card className="theater-card text-center py-12">
                <CardContent>
                  <Music className="w-12 h-12 mx-auto text-[hsl(var(--muted-foreground))] mb-3" />
                  <p className="text-[hsl(var(--muted-foreground))]">No auditions available yet. Check back soon!</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {auditions.map((audition) => (
                  <AuditionCard key={audition.id} audition={audition} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Notifications History */}
        {notifications.length > 0 && (
          <div className="mt-12">
            <h2 className="text-xl font-bold text-[hsl(var(--foreground))] flex items-center gap-2 mb-4">
              <Bell className="w-5 h-5 text-[hsl(var(--theater-gold))]" />
              Notification History
            </h2>
            <Card className="theater-card border-[hsl(var(--theater-velvet))]">
              <CardContent className="p-0">
                <ScrollArea className="max-h-64">
                  {notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className="flex items-center justify-between p-4 border-b border-border last:border-0"
                    >
                      <div className="flex items-center gap-3">
                        {notif.type === 'email' ? (
                          <Send className="w-4 h-4 text-blue-400" />
                        ) : (
                          <Bell className="w-4 h-4 text-green-400" />
                        )}
                        <div>
                          <p className="text-sm font-medium text-[hsl(var(--foreground))]">
                            {notif.programName}
                          </p>
                          <p className="text-xs text-[hsl(var(--muted-foreground))]">
                            {notif.theaterName} • {notif.matchScore}% match • {notif.type.toUpperCase()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {notif.status === 'sent' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-400" />
                        )}
                        <span className="text-xs text-[hsl(var(--muted-foreground))]">
                          {new Date(notif.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[hsl(var(--theater-velvet))] py-8 text-center mt-12">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Music className="w-4 h-4 text-[hsl(var(--theater-red))]" />
          <span className="font-bold text-[hsl(var(--theater-cream))]">
            Theatre<span className="text-[hsl(var(--theater-gold))]">Match</span>
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Connecting actors with their stage since 2025
        </p>
      </footer>
      <LegalDisclaimer />
    </div>
  );
}
