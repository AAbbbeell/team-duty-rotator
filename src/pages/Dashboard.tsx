import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Sparkles, LogOut, Settings, CheckCircle2, ArrowRight, Users, Calendar } from "lucide-react";
import {
  activeGroupRotationIndexForWeek,
  assignTasksToMembers,
  getMonday,
  groupTurnForWeek,
  weeksBetween,
  toDateString,
  formatWeekRange,
} from "@/lib/rotation";

interface Group { id: string; name: string; rotation_index: number; }
interface Task { id: string; name: string; description: string | null; rotation_index: number; }
interface Profile { id: string; full_name: string; group_id: string | null; created_at: string; }
interface Completion { id: string; user_id: string; group_id: string; task_id: string; week_start: string; }

export default function Dashboard() {
  const { user, isAdmin, signOut, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [completions, setCompletions] = useState<Completion[]>([]);
  const [rotationStart, setRotationStart] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) navigate("/auth");
  }, [user, authLoading, navigate]);

  const load = async () => {
    if (!user) return;
    const [{ data: prof }, { data: profs }, { data: gs }, { data: ts }, { data: comps }, { data: setting }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("profiles").select("*"),
      supabase.from("groups").select("*").order("rotation_index"),
      supabase.from("tasks").select("*").order("rotation_index"),
      supabase.from("completions").select("*"),
      supabase.from("settings").select("*").eq("id", 1).maybeSingle(),
    ]);
    setProfile(prof);
    setAllProfiles(profs || []);
    setGroups(gs || []);
    setTasks(ts || []);
    setCompletions(comps || []);
    if (setting) setRotationStart(new Date(setting.rotation_start_date + "T00:00:00"));
    setLoading(false);
  };

  useEffect(() => { if (user) load(); }, [user]);

  if (authLoading || loading || !user) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading…</div>;
  }

  const monday = getMonday(new Date());
  const weekNum = rotationStart ? weeksBetween(rotationStart, monday) : 0;
  const weekStartStr = toDateString(monday);
  const groupCount = groups.length;
  const activeGroupRotationIndex = activeGroupRotationIndexForWeek(weekNum, groupCount);
  const activeGroup = activeGroupRotationIndex === null
    ? null
    : groups.find((g) => g.rotation_index === activeGroupRotationIndex) || null;

  const myGroup = groups.find((g) => g.id === profile?.group_id);
  const myGroupTurnThisWeek = myGroup ? groupTurnForWeek(weekNum, myGroup.rotation_index, groupCount) : null;
  const isMyGroupOnDuty = !!myGroup && myGroupTurnThisWeek !== null;
  const weeksUntilMyGroup = myGroup && activeGroupRotationIndex !== null
    ? (myGroup.rotation_index - activeGroupRotationIndex + groupCount) % groupCount
    : null;
  const nextOnDutyOffsetWeeks = weeksUntilMyGroup === null
    ? null
    : weeksUntilMyGroup === 0
      ? groupCount
      : weeksUntilMyGroup;
  const nextOnDutyWeekNum = nextOnDutyOffsetWeeks === null ? null : weekNum + nextOnDutyOffsetWeeks;
  const nextOnDutyMonday = nextOnDutyOffsetWeeks === null
    ? null
    : new Date(monday.getTime() + nextOnDutyOffsetWeeks * 7 * 24 * 60 * 60 * 1000);
  const myGroupMembers = myGroup
    ? allProfiles.filter((p) => p.group_id === myGroup.id)
    : [];
  const myAssignments = myGroup && myGroupTurnThisWeek !== null
    ? assignTasksToMembers(myGroupMembers, tasks, myGroupTurnThisWeek, myGroup.rotation_index)
    : [];
  const myAssignment = myAssignments.find((assignment) => assignment.member.id === user.id) || null;
  const myNextGroupTurn = myGroup && nextOnDutyWeekNum !== null
    ? groupTurnForWeek(nextOnDutyWeekNum, myGroup.rotation_index, groupCount)
    : null;
  const myNextAssignment = myGroup && myNextGroupTurn !== null
    ? assignTasksToMembers(myGroupMembers, tasks, myNextGroupTurn, myGroup.rotation_index).find((assignment) => assignment.member.id === user.id) || null
    : null;

  const myTaskThisWeek = myAssignment?.task ?? null;
  const myTaskNextWeek = myNextAssignment?.task ?? null;

  const myCompletion = completions.find((c) => c.user_id === user.id && c.week_start === weekStartStr && c.task_id === myTaskThisWeek?.id);

  const toggleDone = async () => {
    if (!isMyGroupOnDuty || !myTaskThisWeek || !myGroup || !myAssignment) {
      toast.error("Your group is off duty this week");
      return;
    }
    if (myCompletion) {
      const { error } = await supabase.from("completions").delete().eq("id", myCompletion.id);
      if (error) return toast.error(error.message);
      toast("Marked as not done");
    } else {
      const { error } = await supabase.from("completions").insert({
        user_id: user.id, group_id: myGroup.id, task_id: myTaskThisWeek.id, week_start: weekStartStr,
      });
      if (error) return toast.error(error.message);
      toast.success("Nice work! Task ticked off ✨");
    }
    load();
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/50 backdrop-blur sticky top-0 z-10">
        <div className="container flex items-center justify-between py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl gradient-hero flex items-center justify-center shadow-glow">
            </div>
            <span className="font-display font-bold text-lg">CleanRoster</span>
          </Link>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Button variant="ghost" size="sm" asChild>
                <Link to="/admin"><Settings className="w-4 h-4 mr-1" />Admin</Link>
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => { signOut(); navigate("/"); }}>
              <LogOut className="w-4 h-4 mr-1" />Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-8 max-w-4xl">
        <div className="mb-8">
          <p className="text-muted-foreground text-sm flex items-center gap-2">
            <Calendar className="w-4 h-4" /> Week of {formatWeekRange(monday)}
          </p>
          <h1 className="font-display text-4xl font-bold mt-1">
            Hi {profile?.full_name?.split(" ")[0] || "there"} 
          </h1>
        </div>

        {!profile?.group_id ? (
          <Card className="p-8 text-center gradient-card shadow-soft">
            <Users className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <h2 className="font-display text-xl font-semibold mb-2">You're not in a group yet</h2>
            <p className="text-muted-foreground">Ask your admin to assign you to a group so you can see your task.</p>
          </Card>
        ) : !isMyGroupOnDuty ? (
          <Card className="p-8 text-center gradient-card shadow-soft">
            <Users className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <h2 className="font-display text-xl font-semibold mb-2">{myGroup?.name} is off duty this week</h2>
            <p className="text-muted-foreground">
              {typeof weeksUntilMyGroup === "number"
                ? `${myGroup?.name} is up again in ${weeksUntilMyGroup} week${weeksUntilMyGroup === 1 ? "" : "s"}.`
                : "Your next on-duty week will appear once groups are loaded."}
            </p>
          </Card>
        ) : (
          <>
            <Card className={`p-8 mb-6 gradient-card shadow-elegant transition-smooth ${myCompletion ? "ring-2 ring-success" : ""}`}>
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <Badge variant="secondary" className="mb-2">{myGroup?.name} · This week</Badge>
                  <h2 className="font-display text-3xl font-bold">{myTaskThisWeek?.name}</h2>
                  {myTaskThisWeek?.description && (
                    <p className="text-muted-foreground mt-1">{myTaskThisWeek.description}</p>
                  )}
                  <p className="text-sm text-muted-foreground mt-3">
                    {myAssignment ? `${myAssignment.member.full_name} is on ${myAssignment.task.name}` : "No assignment available"}
                  </p>
                </div>
                {myCompletion && <CheckCircle2 className="w-10 h-10 text-success shrink-0" />}
              </div>

              <label className="flex items-center gap-3 p-4 rounded-xl bg-secondary/60 cursor-pointer hover:bg-secondary transition-smooth">
                <Checkbox checked={!!myCompletion} onCheckedChange={toggleDone} className="w-6 h-6" />
                <div>
                  <div className="font-semibold">
                    {myCompletion ? "Done — great job!" : "Mark as done"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {myCompletion
                      ? `Completed ${new Date(myCompletion.id ? completions.find(c=>c.id===myCompletion.id)?.week_start || "" : "").toLocaleDateString() || "this week"}`
                      : "Tick the box once you've finished this week's task"}
                  </div>
                </div>
              </label>
            </Card>

            <Card className="p-6 mb-6 shadow-soft">
              <div className="flex items-center gap-3 text-muted-foreground text-sm mb-3">
                <ArrowRight className="w-4 h-4" />
                <span>
                  Next on-duty week
                  {nextOnDutyMonday ? ` (${formatWeekRange(nextOnDutyMonday)})` : ""}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-display text-xl font-semibold">{myTaskNextWeek?.name}</div>
                  <p className="text-sm text-muted-foreground">{myTaskNextWeek?.description}</p>
                </div>
                <Badge variant="outline">{myGroup?.name}</Badge>
              </div>
            </Card>
          </>
        )}

        {/* Whole-team view */}
        <h2 className="font-display text-2xl font-bold mb-4 mt-10">This week's roster</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {groups.map((g) => {
            const members = allProfiles.filter((p) => p.group_id === g.id);
            const groupTurn = groupTurnForWeek(weekNum, g.rotation_index, groupCount);
            const isOnDuty = groupTurn !== null;
            const assignments = groupTurn === null
              ? []
              : assignTasksToMembers(members, tasks, groupTurn, g.rotation_index);
            const isActiveTeam = g.id === activeGroup?.id;
            const doneCount = assignments.filter(({ member, task }) => completions.some((c) => c.user_id === member.id && c.week_start === weekStartStr && c.task_id === task.id)).length;
            return (
              <Card
                key={g.id}
                className={`p-5 gradient-card shadow-soft transition-smooth ${isActiveTeam ? "ring-2 ring-primary/70 shadow-elegant bg-primary/5" : ""}`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge className={isActiveTeam ? "bg-primary text-primary-foreground" : ""} variant={isActiveTeam ? "default" : "outline"}>
                    {g.name}
                  </Badge>
                  {isActiveTeam && <Badge variant="secondary">On duty</Badge>}
                </div>
                <h3 className="font-display text-lg font-bold">Weekly assignments</h3>
                <div className="text-xs text-muted-foreground mb-3">
                  {isOnDuty ? `${doneCount}/${members.length} completed` : "Off duty this week"}
                </div>
                <ul className="space-y-1.5">
                  {!isOnDuty && <li className="text-sm text-muted-foreground italic">This team is not assigned this week</li>}
                  {assignments.map(({ member, task }) => {
                    const done = completions.some((c) => c.user_id === member.id && c.week_start === weekStartStr && c.task_id === task.id);
                    return (
                      <li key={member.id} className="flex items-center gap-2 text-sm">
                        {done ? <CheckCircle2 className="w-4 h-4 text-success" /> : <div className="w-4 h-4 rounded-full border-2 border-muted" />}
                        <span className={done ? "text-muted-foreground line-through" : ""}>{member.full_name}</span>
                        <span className="text-muted-foreground">· {task.name}</span>
                      </li>
                    );
                  })}
                  {members.length === 0 && <li className="text-sm text-muted-foreground italic">No members yet</li>}
                </ul>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
}
 