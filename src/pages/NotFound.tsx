import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";
import { Music, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[hsl(var(--theater-dark))] p-4">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-[hsl(var(--theater-red))] mb-6 theater-glow">
          <Music className="w-10 h-10 text-[hsl(var(--primary-foreground))]" />
        </div>
        <h1 className="text-6xl font-bold text-[hsl(var(--theater-cream))] mb-2">404</h1>
        <p className="text-xl text-[hsl(var(--muted-foreground))] mb-2">Curtain call on this page.</p>
        <p className="text-muted-foreground mb-8">The stage you're looking for doesn't exist.</p>
        <Link to="/">
          <Button variant="outline" className="gap-2 border-[hsl(var(--theater-velvet))] text-[hsl(var(--theater-cream))] hover:bg-[hsl(var(--theater-velvet))]">
            <ArrowLeft className="w-4 h-4" />
            Return to Home
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
