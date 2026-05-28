import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Music, UserPlus, Mail, Lock, User, Calendar, Shield, AlertTriangle, ArrowLeft } from 'lucide-react';

const MIN_AGE = 13; // COPPA — federal law, applies to all US states
const ADULT_AGE = 18;

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Parental consent fields (shown when 13-17)
  const [parentName, setParentName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [parentConsent, setParentConsent] = useState(false);

  const age = dateOfBirth ? calculateAge(dateOfBirth) : null;
  const isMinor = age !== null && age >= MIN_AGE && age < ADULT_AGE;
  const isUnderMinAge = age !== null && age < MIN_AGE;

  function calculateAge(dob: string): number {
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!dateOfBirth) {
      setError('Date of birth is required.');
      return;
    }

    if (isUnderMinAge) {
      setError(`You must be at least ${MIN_AGE} years old to use TheatreMatch. This is required by the Children's Online Privacy Protection Act (COPPA).`);
      return;
    }

    if (isMinor && !parentConsent) {
      setError('Parent/guardian consent is required for users under 18.');
      return;
    }

    if (isMinor && (!parentName || !parentEmail)) {
      setError('Parent/guardian name and email are required for users under 18.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    const result = await signup(email, password, name, {
      dateOfBirth,
      isMinor: isMinor || false,
      parentName: isMinor ? parentName : null,
      parentEmail: isMinor ? parentEmail : null,
      parentConsent: isMinor ? parentConsent : false,
    });
    setLoading(false);

    if (result.success) {
      navigate('/profile/create');
    } else {
      setError(result.error || 'Signup failed.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[hsl(var(--theater-dark))] p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 right-10 w-64 h-64 bg-[hsl(var(--theater-red))] opacity-5 rounded-full blur-3xl" />
        <div className="absolute bottom-10 left-10 w-96 h-96 bg-[hsl(var(--theater-gold))] opacity-5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[hsl(var(--theater-red))] mb-4 theater-glow">
            <Music className="w-8 h-8 text-[hsl(var(--primary-foreground))]" />
          </div>
          <h1 className="text-3xl font-bold text-[hsl(var(--theater-cream))] tracking-tight">
            Theatre<span className="text-[hsl(var(--theater-gold))]">Match</span>
          </h1>
          <p className="text-[hsl(var(--muted-foreground))] mt-2">
            Join the stage. Create your actor profile.
          </p>
        </div>

        <Card className="border-[hsl(var(--theater-velvet))] bg-[hsl(var(--card))] shadow-xl">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[hsl(var(--theater-red))]" />
              Create Account
            </CardTitle>
            <CardDescription>Set up your account to start matching with theater programs.</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm dark:bg-red-950 dark:border-red-800 dark:text-red-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="name"
                    type="text"
                    placeholder="Your full name"
                    className="pl-10"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="dob">Date of Birth</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="dob"
                    type="date"
                    className="pl-10"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>
                {age !== null && !isUnderMinAge && (
                  <p className="text-xs text-[hsl(var(--muted-foreground))]">
                    Age: {age} {isMinor ? '(minor — parental consent required)' : '(adult)'}
                  </p>
                )}
                {isUnderMinAge && (
                  <p className="text-xs text-red-400 flex items-center gap-1">
                    <Shield className="w-3 h-3" />
                    Users must be at least {MIN_AGE} years old (COPPA compliance).
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    className="pl-10"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="Min. 6 characters"
                    className="pl-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Parental Consent Section — shown for ages 13-17 */}
              {isMinor && (
                <div className="border border-[hsl(var(--theater-gold))]/40 rounded-lg p-4 space-y-3 bg-[hsl(var(--theater-gold))]/5">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[hsl(var(--theater-gold))]" />
                    <p className="text-sm font-medium text-[hsl(var(--theater-gold))]">Parent/Guardian Consent Required</p>
                  </div>
                  <p className="text-xs text-[hsl(var(--muted-foreground))]">
                    Since you are under 18, a parent or legal guardian must provide consent for you to use TheatreMatch.
                    By providing their information below, they confirm they have read and agree to our Terms of Service and Privacy Policy.
                  </p>

                  <div className="space-y-2">
                    <Label htmlFor="parentName" className="text-xs">Parent/Guardian Full Name</Label>
                    <Input
                      id="parentName"
                      type="text"
                      placeholder="Parent or guardian's full legal name"
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      required={isMinor}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="parentEmail" className="text-xs">Parent/Guardian Email</Label>
                    <Input
                      id="parentEmail"
                      type="email"
                      placeholder="parent@example.com"
                      value={parentEmail}
                      onChange={(e) => setParentEmail(e.target.value)}
                      required={isMinor}
                    />
                  </div>

                  <div className="flex items-start gap-2">
                    <Checkbox
                      id="parentConsent"
                      checked={parentConsent}
                      onCheckedChange={(v) => setParentConsent(v === true)}
                      className="mt-1"
                    />
                    <Label htmlFor="parentConsent" className="text-xs text-[hsl(var(--foreground))] leading-relaxed">
                      I am the parent or legal guardian of this user. I consent to their use of TheatreMatch, including creating a profile, browsing theater programs and auditions, and receiving email notifications. I understand I can revoke this consent at any time by contacting support.
                    </Label>
                  </div>
                </div>
              )}

              {/* Legal notice for all users */}
              <div className="p-3 rounded-lg bg-[hsl(var(--muted))]/30 border border-[hsl(var(--border))]">
                <p className="text-xs text-[hsl(var(--muted-foreground))] leading-relaxed">
                  By creating an account, you agree to TheatreMatch's{' '}
                  <span className="text-[hsl(var(--primary))]">Terms of Service</span> and{' '}
                  <span className="text-[hsl(var(--primary))]">Privacy Policy</span>.
                  We comply with COPPA and do not knowingly collect information from children under {MIN_AGE}.
                  Users under {ADULT_AGE} require verified parental consent.
                </p>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button
                type="submit"
                className="w-full bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,30%)] text-[hsl(var(--primary-foreground))]"
                disabled={loading || isUnderMinAge}
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </Button>
              <p className="text-sm text-muted-foreground text-center">
                Already have an account?{' '}
                <Link to="/login" className="text-[hsl(var(--primary))] hover:underline font-medium">
                  Sign in
                </Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
