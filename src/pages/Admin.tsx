import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Sparkles, ArrowLeft, Shield } from "lucide-react";
import { getMonday, toDateString } from "@/lib/rotation";

interface Profile { id: string; full_name: string; group_id: string | null; }
interface Group { id: string; name: string; rotation_index: number; }

export default function Admin() {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [admins, setAdmins] = useState<string[]>([]);
  const [rotationStart, setRotationStart] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading) {
      if (!user) navigate("/auth");
      else if (!isAdmin) navigate("/dashboard");
    }
  }, [user, isAdmin, authLoading, navigate]);

  const load = async () => {
    const [{ data: profs }, { data: gs }, { data: roles }, { data: setting }] = await Promise.all([
      supabase.from("profiles").select("*").order("full_name"),
      supabase.from("groups").select("*").order("rotation_index"),
      supabase.from("user_roles").select("user_id").eq("role", "admin"),
      supabase.from("settings").select("*").eq("id", 1).maybeSingle(),
    ]);
    setProfiles(profs || []);
    setGroups(gs || []);
    setAdmins((roles || []).map((r) => r.user_id));
    if (setting) setRotationStart(setting.rotation_start_date);
    setLoading(false);
  };

  useEffect(() => { if (isAdmin) load(); }, [isAdmin]);

  const assignGroup = async (profileId: string, groupId: string | null) => {
    const { error } = await supabase.from("profiles").update({ group_id: groupId }).eq("id", profileId);
    if (error) return toast.error(error.message);
    toast.success("Group updated");
    load();
  };

  const toggleAdmin = async (profileId: string) => {
    if (admins.includes(profileId)) {
      const { error } = await supabase.from("user_roles").delete().eq("user_id", profileId).eq("role", "admin");
      if (error) return toast.error(error.message);
    } else {
      const { error } = await supabase.from("user_roles").insert({ user_id: profileId, role: "admin" });
      if (error) return toast.error(error.message);
    }
    load();
  };

  const saveRotationStart = async () => {
    const monday = toDateString(getMonday(new Date(rotationStart + "T00:00:00")));
    const { error } = await supabase.from("settings").update({ rotation_start_date: monday }).eq("id", 1);
    if (error) return toast.error(error.message);
    setRotationStart(monday);
    toast.success("Rotation anchor updated");
  };

  if (authLoading || loading || !isAdmin) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading…</div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/50 backdrop-blur sticky top-0 z-10">
        <div className="container flex items-center justify-between py-4">
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl gradient-hero flex items-center justify-center shadow-glow">
              <Sparkles className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-lg">CleanRoster</span>
          </Link>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/dashboard"><ArrowLeft className="w-4 h-4 mr-1" />Back</Link>
          </Button>
        </div>
      </header>

      <main className="container py-8 max-w-4xl space-y-8">
        <div>
          <Badge className="mb-2"><Shield className="w-3 h-3 mr-1" />Admin</Badge>
          <h1 className="font-display text-4xl font-bold">Manage roster</h1>
          <p className="text-muted-foreground">Assign people to groups, manage admins, and tune the rotation.</p>
        </div>

        <Card className="p-6 shadow-soft">
          <h2 className="font-display text-xl font-semibold mb-4">Rotation anchor</h2>
          <p className="text-sm text-muted-foreground mb-4">
            The rotation starts from this Monday. Each 3-person team keeps the same weekly task order, and the members inside the team rotate through the tasks for fairness.
          </p>
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <Label htmlFor="rs">Start date (will snap to Monday)</Label>
              <Input id="rs" type="date" value={rotationStart} onChange={(e) => setRotationStart(e.target.value)} />
            </div>
            <Button onClick={saveRotationStart}>Save</Button>
          </div>
        </Card>

        <Card className="p-6 shadow-soft">
          <h2 className="font-display text-xl font-semibold mb-4">People ({profiles.length})</h2>
          <div className="space-y-2">
            {profiles.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-3 p-3 rounded-lg bg-secondary/40">
                <div className="flex-1 min-w-[140px]">
                  <div className="font-semibold">{p.full_name}</div>
                  {admins.includes(p.id) && <Badge variant="outline" className="mt-0.5 text-xs"><Shield className="w-3 h-3 mr-1" />Admin</Badge>}
                </div>
                <Select value={p.group_id || "none"} onValueChange={(v) => assignGroup(p.id, v === "none" ? null : v)}>
                  <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No group</SelectItem>
                    {groups.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button size="sm" variant={admins.includes(p.id) ? "secondary" : "outline"} onClick={() => toggleAdmin(p.id)}>
                  {admins.includes(p.id) ? "Remove admin" : "Make admin"}
                </Button>
              </div>
            ))}
            {profiles.length === 0 && <p className="text-muted-foreground text-sm">No users yet. Have people sign up at /auth.</p>}
          </div>
        </Card>
      </main>
    </div>
  );
}
