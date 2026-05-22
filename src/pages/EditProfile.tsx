import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { ActorProfile, VocalRange, ExperienceLevel } from '@/types';
import { getProfileByUserId, saveProfile } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Music, User, MapPin, Mic, Star, ArrowLeft, Save, Loader2 } from 'lucide-react';

const VOCAL_RANGES: VocalRange[] = [
  'Soprano', 'Mezzo-Soprano', 'Alto', 'Tenor', 'Baritone', 'Bass', 'Countertenor',
];

const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'Beginner', 'Intermediate', 'Advanced', 'Professional',
];

export default function EditProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ActorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;

    async function load() {
      const existing = await getProfileByUserId(user!.id);
      if (existing) {
        setProfile(existing);
      } else {
        navigate('/profile/create');
      }
      setLoading(false);
    }

    load();
  }, [user, navigate]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);

    const updated: ActorProfile = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };

    await saveProfile(updated);
    setSaving(false);
    navigate('/dashboard');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[hsl(var(--theater-dark))] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[hsl(var(--theater-red))] animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[hsl(var(--theater-dark))] flex items-center justify-center">
        <p className="text-[hsl(var(--foreground))]">Profile not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[hsl(var(--theater-dark))] p-4">
      <div className="max-w-2xl mx-auto pt-8 pb-16">
        <Button
          variant="ghost"
          onClick={() => navigate('/dashboard')}
          className="mb-6 gap-2 text-[hsl(var(--foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]/50"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Button>

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[hsl(var(--theater-red))] mb-4 theater-glow">
            <Music className="w-7 h-7 text-[hsl(var(--primary-foreground))]" />
          </div>
          <h1 className="text-3xl font-bold text-[hsl(var(--foreground))]">
            Edit Your Profile
          </h1>
          <p className="text-[hsl(var(--muted-foreground))] mt-2">
            Update your stats to refine your match scores.
          </p>
        </div>

        <Card className="border-[hsl(var(--theater-velvet))] bg-[hsl(var(--card))] shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-[hsl(var(--theater-red))]" />
              Profile Details
            </CardTitle>
            <CardDescription>Changes will immediately affect your match scores.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-[hsl(var(--theater-gold))]" />
                  Age: <span className="font-bold text-[hsl(var(--theater-gold))]">{profile.age}</span>
                </Label>
                <Slider
                  value={[profile.age]}
                  onValueChange={([v]) => setProfile({ ...profile, age: v })}
                  min={16}
                  max={65}
                  step={1}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-[hsl(var(--muted-foreground))]">
                  <span>16</span>
                  <span>65</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Mic className="w-4 h-4 text-[hsl(var(--theater-red))]" />
                  Vocal Range
                </Label>
                <Select
                  value={profile.vocalRange}
                  onValueChange={(v) => setProfile({ ...profile, vocalRange: v as VocalRange })}
                >
                  <SelectTrigger>
                    <SelectValue />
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
                  placeholder="e.g., Chicago, IL"
                  value={profile.location}
                  onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-[hsl(var(--theater-red))]" />
                  Experience Level
                </Label>
                <Select
                  value={profile.experienceLevel}
                  onValueChange={(v) => setProfile({ ...profile, experienceLevel: v as ExperienceLevel })}
                >
                  <SelectTrigger>
                    <SelectValue />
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
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  rows={4}
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,30%)] text-[hsl(var(--primary-foreground))] gap-2"
                disabled={saving}
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
