import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sparkles, CheckCircle2, RotateCw, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const Index = () => {
  const { session } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container flex items-center justify-between py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl gradient-hero flex items-center justify-center shadow-glow">
              <Sparkles className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-lg">CleanRoster</span>
          </Link>
          <Button asChild variant="ghost">
            <Link to={session ? "/dashboard" : "/auth"}>{session ? "Dashboard" : "Sign in"}</Link>
          </Button>
        </div>
      </header>

      <main>
        <section className="container py-20 md:py-28 text-center max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-sm mb-6">
            <Sparkles className="w-3.5 h-3.5" /> Fair, automated cleaning rotations
          </div>
          <h1 className="font-display text-5xl md:text-6xl font-extrabold leading-tight tracking-tight">
            A cleaning roster that<br />
            <span className="bg-clip-text text-transparent gradient-hero">runs itself.</span>
          </h1>
          <p className="text-lg text-muted-foreground mt-6 max-w-xl mx-auto">
            Three groups. Three tasks. Sweeping, mopping, and washing the restroom — rotated weekly so everyone takes their turn.
          </p>
          <div className="flex flex-wrap gap-3 justify-center mt-8">
            <Button asChild size="lg" className="shadow-elegant">
              <Link to={session ? "/dashboard" : "/auth"}>Get started</Link>
            </Button>
          </div>
        </section>

        <section className="container pb-24 grid md:grid-cols-3 gap-5 max-w-5xl">
          {[
            { icon: Users, title: "Groups of 3", desc: "Organize your team into three groups that share each weekly duty." },
            { icon: RotateCw, title: "Weekly rotation", desc: "Tasks shift automatically every Monday — no spreadsheets, no arguments." },
            { icon: CheckCircle2, title: "One-tap done", desc: "Sign in, see your task, tick it off. Everyone sees who's caught up." },
          ].map(({ icon: Icon, title, desc }) => (
            <Card key={title} className="p-6 gradient-card shadow-soft">
              <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-4">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold mb-1">{title}</h3>
              <p className="text-sm text-muted-foreground">{desc}</p>
            </Card>
          ))}
        </section>
      </main>

      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        Built with care · CleanRoster
      </footer>
    </div>
  );
};

export default Index;
