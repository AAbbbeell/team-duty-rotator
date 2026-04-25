// Rotation logic: deterministic based on week number since rotation_start_date.
// 3 groups, 3 tasks. Each week, group with rotation_index g does task with
// rotation_index = (g + weekNumber) % 3.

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

export function taskIndexForGroup(groupRotationIndex: number, weekNumber: number, taskCount = 3): number {
  return ((groupRotationIndex + weekNumber) % taskCount + taskCount) % taskCount;
}

export function formatWeekRange(monday: Date): string {
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return `${fmt(monday)} – ${fmt(sunday)}`;
}
