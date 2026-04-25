// Rotation logic: deterministic based on week number since rotation_start_date.
// 3 groups, 3 tasks. Each week, group with rotation_index g does task with
// rotation_index = (g + weekNumber) % 3.

export interface RotationMember {
  id: string;
  full_name: string;
  created_at?: string;
}

export interface RotationTask {
  id: string;
  name: string;
  description: string | null;
  rotation_index: number;
}

export interface MemberTaskAssignment {
  member: RotationMember;
  task: RotationTask;
}

export function getMonday(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = (day === 0 ? -6 : 1 - day);
  d.setDate(d.getDate() + diff);
  return d;
}

export function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function weeksBetween(start: Date, current: Date): number {
  const ms = current.getTime() - start.getTime();
  return Math.floor(ms / (7 * 24 * 60 * 60 * 1000));
}

export function taskIndexForGroup(_groupRotationIndex: number, weekNumber: number, taskCount = 3): number {
  return ((weekNumber % taskCount) + taskCount) % taskCount;
}

export function activeGroupRotationIndexForWeek(weekNumber: number, groupCount: number): number | null {
  if (groupCount <= 0) return null;
  return ((weekNumber % groupCount) + groupCount) % groupCount;
}

export function groupTurnForWeek(weekNumber: number, groupRotationIndex: number, groupCount: number): number | null {
  if (groupCount <= 0) return null;
  const delta = weekNumber - groupRotationIndex;
  if (delta < 0) return null;
  if (delta % groupCount !== 0) return null;
  return Math.floor(delta / groupCount);
}

export function sortMembersForRotation<T extends RotationMember>(members: T[]): T[] {
  return [...members].sort((left, right) => {
    if (left.created_at && right.created_at && left.created_at !== right.created_at) {
      return left.created_at.localeCompare(right.created_at);
    }

    if (left.full_name !== right.full_name) {
      return left.full_name.localeCompare(right.full_name);
    }

    return left.id.localeCompare(right.id);
  });
}

export function assignTasksToMembers(
  members: RotationMember[],
  tasks: RotationTask[],
  groupTurnNumber: number,
  groupRotationIndex: number,
): MemberTaskAssignment[] {
  if (members.length === 0 || tasks.length === 0) {
    return [];
  }

  const sortedMembers = sortMembersForRotation(members);
  // Enforce a stable task order so every team rotates as: Sweeping -> Mopping -> Washing Restroom.
  const sortedTasks = [...tasks].sort((left, right) => left.rotation_index - right.rotation_index);
  const startIndex = taskIndexForGroup(groupRotationIndex, groupTurnNumber, sortedTasks.length);

  return sortedMembers.map((member, memberIndex) => ({
    member,
    task: sortedTasks[(startIndex + memberIndex) % sortedTasks.length],
  }));
}

export function formatWeekRange(monday: Date): string {
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return `${fmt(monday)} – ${fmt(sunday)}`;
}
