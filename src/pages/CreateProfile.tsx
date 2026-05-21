import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { ActorProfile, VocalRange, ExperienceLevel } from '@/types';
import { saveProfile } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Music, User, MapPin, Mic, Star, ArrowRight, Shield, AlertTriangle } from 'lucide-react';

const VOCAL_RANGES: VocalRange[] = [
  'Soprano', 'Mezzo-Soprano', 'Alto', 'Tenor', 'Baritone', 'Bass', 'Countertenor',
];

const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'Beginner', 'Intermediate', 'Advanced', 'Professional',
];

// Age of majority by state (18 in most, 19 in AL/NE, 21 in MS)
function getAgeOfMajority(state: string): number {
  const minorityStates: Record<string, number> = {
    'AL': 19, 'alabama': 19,
    'NE': 19, 'nebraska': 19,
    'MS': 21, 'mississippi': 21,
  };
  const st = state.trim().toUpperCase();
  return minorityStates[st] || 18;
}

function isMinor(age: number, location: string): boolean {
  const stateCode = location.split(',').pop()?.trim() || '';
  const majorityAge = getAgeOfMajority(stateCode);
  return age < majorityAge;
}

export default function CreateProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.user_metadata?.name || user?.email || '');
  const [age, setAge] = useState(25);
  const [vocalRange, setVocalRange] = useState<VocalRange>('Tenor');
  const [location, setLocation] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('Intermediate');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);

  // Parental consent fields
  const [parentEmail, setParentEmail] = useState('');
  const [parentConsentChecked, setParentConsentChecked] = useState(false);
  const [privacyAgreed, setPrivacyAgreed] = useState(false);

  const minor = isMinor(age, location);
  const majorityAge = location.includes(',') ? getAgeOfMajority(location.split(',').pop()!.trim()) : 18;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (minor && !parentConsentChecked) return;
    if (!privacyAgreed) return;

    setSaving(true);

    const profile: ActorProfile = {
      id: user.id,
      userId: user.id,
      name,
      age,
      vocalRange,
      location,
      experienceLevel,
      bio,
      alertsEnabled: false,
      alertEmail: null,
      alertPhone: null,
      alertForPrograms: true,
      alertForAuditions: true,
      alertMinScore: 70,
      isMinor: minor,
      parentEmail: minor ? parentEmail : null,
      parentConsent: minor ? parentConsentChecked : false,
      parentConsentDate: minor ? new Date().toISOString() : null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await saveProfile(profile);
    setSaving(false);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[hsl(var(--theater-dark))] p-4">
      <div className="max-w-2xl mx-auto pt-8 pb-16">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[hsl(var(--theater-red))] mb-4 theater-glow">
            <Music className="w-7 h-7 text-[hsl(var(--primary-foreground))]" />
          </div>
          <h1 className="text-3xl font-bold text-[hsl(var(--foreground))]">
            Create Your Actor Profile
          </h1>
          <p className="text-[hsl(var(--muted-foreground))] mt-2">
            This helps our matching engine find the best opportunities for you.
          </p>
        </div>

        <Card className="border-[hsl(var(--theater-velvet))] bg-[hsl(var(--card))] shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-[hsl(var(--theater-red))]" />
              Profile Details
            </CardTitle>
            <CardDescription>All fields are used to calculate your match scores.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-[hsl(var(--theater-gold))]" />
                  Age: <span className="font-bold text-[hsl(var(--theater-gold))]">{age}</span>
                </Label>
                <Slider
                  value={[age]}
                  onValueChange={([v]) => setAge(v)}
                  min={8}
                  max={65}
                  step={1}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-[hsl(var(--muted-foreground))]">
                  <span>8</span>
                  <span>65</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Mic className="w-4 h-4 text-[hsl(var(--theater-red))]" />
                  Vocal Range
                </Label>
                <Select value={vocalRange} onValueChange={(v) => setVocalRange(v as VocalRange)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select vocal range" />
                  </SelectTrigger>
                  <SelectContent>
                    {VOCAL_RANGES.map((range) => (
                      <SelectItem key={range} value={range}>
                        {range}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[hsl(var(--theater-red))]" />
                  Location
                </Label>
                <Input
                  placeholder="e.g., Chicago, IL or New York, NY"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                />
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  Enter city and state for regional matching (e.g., "Austin, TX")
                </p>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-[hsl(var(--theater-red))]" />
                  Experience Level
                </Label>
                <Select
                  value={experienceLevel}
                  onValueChange={(v) => setExperienceLevel(v as ExperienceLevel)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select experience level" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPERIENCE_LEVELS.map((level) => (
                      <SelectItem key={level} value={level}>
                        {level}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="bio">Bio (Optional)</Label>
                <Textarea
                  id="bio"
                  placeholder="Tell us a bit about your training, notable roles, and what you're looking for..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={4}
                />
              </div>

              {/* Parental Consent Section */}
              {minor && (
                <div className="border-2 border-amber-500/40 rounded-lg p-4 bg-amber-500/5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-amber-400" />
                    <h3 className="font-semibold text-amber-400">Parental Consent Required</h3>
                  </div>
                  <Alert variant="destructive" className="bg-amber-500/10 border-amber-500/30 text-amber-300">
                    <AlertTriangle className="w-4 h-4" />
                    <AlertDescription>
                      You are under {majorityAge} (the age of majority in your state). A parent or legal guardian must provide consent before you can use TheatreMatch. Your profile will not be visible to theaters until consent is verified.
                    </AlertDescription>
                  </Alert>

                  <div className="space-y-2">
                    <Label htmlFor="parentEmail">Parent/Guardian Email</Label>
                    <Input
                      id="parentEmail"
                      type="email"
                      value={parentEmail}
                      onChange={(e) => setParentEmail(e.target.value)}
                      placeholder="parent@example.com"
                      required={minor}
                    />
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">
                      We will send a verification email to your parent/guardian.
                    </p>
                  </div>

                  <div className="flex items-start gap-3">
                    <Checkbox
                      id="parentConsent"
                      checked={parentConsentChecked}
                      onCheckedChange={(v) => setParentConsentChecked(v === true)}
                      className="mt-1 border-amber-500/50 data-[state=checked]:bg-amber-500"
                    />
                    <Label htmlFor="parentConsent" className="text-sm text-[hsl(var(--foreground))] cursor-pointer">
                      I am the parent or legal guardian of this user and I consent to their use of TheatreMatch, including creating a profile, viewing theater programs and audition listings, and receiving notifications. I understand I can revoke this consent at any time by contacting support.
                    </Label>
                  </div>

                  <div className="text-xs text-[hsl(var(--muted-foreground))] space-y-1">
                    <p><strong>Important legal notes by state:</strong></p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>Most states: age of majority is <strong>18</strong></li>
                      <li>Alabama & Nebraska: age of majority is <strong>19</strong></li>
                      <li>Mississippi: age of majority is <strong>21</strong></li>
                      <li>Under COPPA (federal law), we do not knowingly collect data from children under 13 without verified parental consent</li>
                      <li>California: additional privacy rights under CCPA for minors 13-16</li>
                    </ul>
                  </div>
                </div>
              )}

              {/* Privacy Agreement */}
              <div className="flex items-start gap-3">
                <Checkbox
                  id="privacyAgreed"
                  checked={privacyAgreed}
                  onCheckedChange={(v) => setPrivacyAgreed(v === true)}
                  className="mt-1"
                />
                <Label htmlFor="privacyAgreed" className="text-sm text-[hsl(var(--foreground))] cursor-pointer">
                  I agree to the TheatreMatch <a href="#" className="text-[hsl(var(--theater-gold))] underline">Privacy Policy</a> and <a href="#" className="text-[hsl(var(--theater-gold))] underline">Terms of Service</a>. I understand my profile information will be used to match me with theater programs and auditions. {minor ? 'As a minor, my parent/guardian has also consented above.' : ''}
                </Label>
              </div>

              <Button
                type="submit"
                className="w-full bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,30%)] text-[hsl(var(--primary-foreground))] gap-2"
                disabled={saving || (minor && !parentConsentChecked) || !privacyAgreed}
              >
                {saving ? 'Saving...' : 'Create Profile & View Matches'}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
