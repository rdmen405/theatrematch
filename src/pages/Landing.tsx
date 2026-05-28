import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import LegalDisclaimer from '@/components/LegalDisclaimer';
import { supabase } from '@/integrations/supabase/client';
import { Music, Sparkles, Bell, GraduationCap, Star, ArrowRight, Mic, MapPin, Trophy, User, Megaphone, Building2 } from 'lucide-react';

export default function Landing() {
  const [programCount, setProgramCount] = useState(24);
  const [auditionCount, setAuditionCount] = useState(15);

  useEffect(() => {
    async function fetchCounts() {
      const [progRes, audRes] = await Promise.all([
        supabase.from('theater_programs').select('id', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('auditions').select('id', { count: 'exact', head: true }).eq('status', 'active'),
      ]);
      if (progRes.count !== null) setProgramCount(progRes.count);
      if (audRes.count !== null) setAuditionCount(audRes.count);
    }
    fetchCounts();
  }, []);
  return (
    <div className="min-h-screen bg-[hsl(var(--theater-dark))]">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 left-10 w-72 h-72 bg-[hsl(var(--theater-red))] opacity-8 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-[hsl(var(--theater-gold))] opacity-8 rounded-full blur-3xl" />
        </div>

        <div className="max-w-5xl mx-auto px-4 pt-20 pb-24 text-center relative z-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-[hsl(var(--theater-red))] mb-6 theater-glow">
            <Music className="w-10 h-10 text-[hsl(var(--primary-foreground))]" />
          </div>

          <h1 className="text-5xl md:text-7xl font-bold text-[hsl(var(--theater-cream))] tracking-tight leading-tight">
            Find Your
            <span className="block text-[hsl(var(--theater-gold))]">Stage</span>
          </h1>

          <p className="mt-6 text-lg text-[hsl(var(--foreground))] max-w-2xl mx-auto leading-relaxed opacity-80">
            TheatreMatch connects actors with training programs, auditions, and theater opportunities nationwide.
            Get personalized match scores, browse open casting calls for kids and adults,
            and never miss a deadline.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/signup">
              <Button size="lg" className="bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,30%)] text-[hsl(var(--primary-foreground))] gap-2 px-8 text-lg">
                Get Started
                <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline" className="gap-2 px-8 text-lg border-[hsl(var(--border))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 pb-24">
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="theater-card border-[hsl(var(--theater-velvet))] text-center">
            <CardContent className="p-8">
              <div className="w-14 h-14 rounded-2xl bg-[hsl(var(--theater-red))]/10 flex items-center justify-center mx-auto mb-5">
                <Sparkles className="w-7 h-7 text-[hsl(var(--theater-red))]" />
              </div>
              <h3 className="text-xl font-bold text-[hsl(var(--foreground))] mb-3">AI Matching Engine</h3>
              <p className="text-[hsl(var(--foreground))] leading-relaxed opacity-80">
                Our algorithm analyzes your vocal range, age, location, and experience to calculate
                a personalized match score for every program.
              </p>
            </CardContent>
          </Card>

          <Card className="theater-card border-[hsl(var(--theater-velvet))] text-center">
            <CardContent className="p-8">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-5">
                <Megaphone className="w-7 h-7 text-emerald-400" />
              </div>
              <h3 className="text-xl font-bold text-[hsl(var(--foreground))] mb-3">Auditions & Programs</h3>
              <p className="text-[hsl(var(--foreground))] leading-relaxed opacity-80">
                Browse training programs and open audition calls. Kids roles (8-18) and adult roles
                are clearly labeled so you can find the right fit.
              </p>
            </CardContent>
          </Card>

          <Card className="theater-card border-[hsl(var(--theater-velvet))] text-center">
            <CardContent className="p-8">
              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center mx-auto mb-5">
                <Bell className="w-7 h-7 text-blue-400" />
              </div>
              <h3 className="text-xl font-bold text-[hsl(var(--foreground))] mb-3">Instant Alerts</h3>
              <p className="text-[hsl(var(--foreground))] leading-relaxed opacity-80">
                Get notified via email or SMS when a high-match program is found.
                Never miss an audition deadline again.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-4xl mx-auto px-4 pb-24">
        <h2 className="text-3xl font-bold text-center text-[hsl(var(--theater-cream))] mb-12">
          How It <span className="text-[hsl(var(--theater-gold))]">Works</span>
        </h2>

        <div className="grid md:grid-cols-4 gap-6">
          {[
            { icon: User, title: 'Create Profile', desc: 'Set your age, vocal range, location, and experience level.' },
            { icon: Sparkles, title: 'Get Matched', desc: 'Our engine scores programs and auditions against your profile.' },
            { icon: Megaphone, title: 'Browse Auditions', desc: 'Find open casting calls with kids and adult roles.' },
            { icon: Bell, title: 'Get Alerts', desc: 'Receive email notifications for new matching opportunities.' },
          ].map((step, i) => (
            <div key={i} className="text-center">
              <div className="w-12 h-12 rounded-xl bg-[hsl(var(--theater-red))]/10 flex items-center justify-center mx-auto mb-4">
                <step.icon className="w-6 h-6 text-[hsl(var(--theater-red))]" />
              </div>
              <div className="text-xs font-bold text-[hsl(var(--theater-gold))] mb-1">STEP {i + 1}</div>
              <h4 className="font-bold text-[hsl(var(--foreground))] mb-2">{step.title}</h4>
              <p className="text-sm text-[hsl(var(--foreground))] opacity-75">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-4xl mx-auto px-4 pb-24">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { value: `${programCount}+`, label: 'Programs', icon: GraduationCap },
            { value: `${auditionCount}+`, label: 'Auditions', icon: Megaphone },
            { value: '6', label: 'Program Types', icon: Star },
            { value: '100%', label: 'Free to Use', icon: Trophy },
          ].map((stat, i) => (
            <Card key={i} className="theater-card border-[hsl(var(--theater-velvet))] text-center">
              <CardContent className="p-6">
                <stat.icon className="w-5 h-5 text-[hsl(var(--theater-gold))] mx-auto mb-2" />
                <div className="text-3xl font-bold text-[hsl(var(--theater-cream))]">{stat.value}</div>
                <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* For Theaters */}
      <section className="max-w-3xl mx-auto px-4 pb-24 text-center">
        <Card className="theater-card border-[hsl(var(--theater-gold))]/30">
          <CardContent className="p-10">
            <Building2 className="w-12 h-12 text-[hsl(var(--theater-gold))] mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-[hsl(var(--theater-cream))] mb-3">
              Are You a Theater Company?
            </h2>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Submit your training programs and audition listings to reach thousands of actors.
              All submissions are reviewed before publishing.
            </p>
            <Link to="/theater-portal">
              <Button size="lg" variant="outline" className="gap-2 px-8 border-[hsl(var(--theater-gold))]/40 text-[hsl(var(--theater-gold))] hover:bg-[hsl(var(--theater-gold))]/10">
                Open Theater Portal
                <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </section>

      {/* CTA */}
      <section className="max-w-3xl mx-auto px-4 pb-24 text-center">
        <Card className="theater-card border-[hsl(var(--theater-red))]/30 theater-glow">
          <CardContent className="p-10">
            <Trophy className="w-12 h-12 text-[hsl(var(--theater-gold))] mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-[hsl(var(--theater-cream))] mb-3">
              Ready to Find Your Next Role?
            </h2>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Join TheatreMatch and let our AI matching engine connect you with the perfect opportunity.
            </p>
            <Link to="/signup">
              <Button size="lg" className="bg-[hsl(var(--theater-red))] hover:bg-[hsl(355,60%,30%)] text-[hsl(var(--primary-foreground))] gap-2 px-8">
                Create Free Account
                <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t border-[hsl(var(--theater-velvet))] py-8 text-center">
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
