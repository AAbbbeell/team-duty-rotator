import { describe, expect, it } from "vitest";
import { activeGroupRotationIndexForWeek, assignTasksToMembers, groupTurnForWeek } from "./rotation";

describe("assignTasksToMembers", () => {
  const members = [
    { id: "1", full_name: "Abel A", created_at: "2026-04-01T00:00:00Z" },
    { id: "2", full_name: "Blessing B", created_at: "2026-04-02T00:00:00Z" },
    { id: "3", full_name: "Caroline C", created_at: "2026-04-03T00:00:00Z" },
  ];

  const tasks = [
    { id: "t1", name: "Sweeping", description: null, rotation_index: 0 },
    { id: "t2", name: "Mopping", description: null, rotation_index: 1 },
    { id: "t3", name: "Washing Restroom", description: null, rotation_index: 2 },
  ];

  it("assigns the initial task order to each member", () => {
    const assignments = assignTasksToMembers(members, tasks, 0, 0);

    expect(assignments.map((assignment) => [assignment.member.full_name, assignment.task.name])).toEqual([
      ["Abel A", "Sweeping"],
      ["Blessing B", "Mopping"],
      ["Caroline C", "Washing Restroom"],
    ]);
  });

  it("rotates the team member tasks on the next week", () => {
    const assignments = assignTasksToMembers(members, tasks, 1, 0);

    expect(assignments.map((assignment) => [assignment.member.full_name, assignment.task.name])).toEqual([
      ["Abel A", "Mopping"],
      ["Blessing B", "Washing Restroom"],
      ["Caroline C", "Sweeping"],
    ]);
  });

  it("cycles back after three weeks", () => {
    const assignments = assignTasksToMembers(members, tasks, 3, 0);

    expect(assignments.map((assignment) => [assignment.member.full_name, assignment.task.name])).toEqual([
      ["Abel A", "Sweeping"],
      ["Blessing B", "Mopping"],
      ["Caroline C", "Washing Restroom"],
    ]);
  });

  it("starts every team from Sweeping on their first on-duty turn", () => {
    const groupAFirstTurn = assignTasksToMembers(members, tasks, 0, 0);
    const groupBFirstTurn = assignTasksToMembers(members, tasks, 0, 1);
    const groupCFirstTurn = assignTasksToMembers(members, tasks, 0, 2);

    const expected = [
      ["Abel A", "Sweeping"],
      ["Blessing B", "Mopping"],
      ["Caroline C", "Washing Restroom"],
    ];

    expect(groupAFirstTurn.map((assignment) => [assignment.member.full_name, assignment.task.name])).toEqual(expected);
    expect(groupBFirstTurn.map((assignment) => [assignment.member.full_name, assignment.task.name])).toEqual(expected);
    expect(groupCFirstTurn.map((assignment) => [assignment.member.full_name, assignment.task.name])).toEqual(expected);
  });

  it("uses task rotation_index order even when tasks are unsorted", () => {
    const unsortedTasks = [tasks[2], tasks[0], tasks[1]];
    const assignments = assignTasksToMembers(members, unsortedTasks, 0, 0);

    expect(assignments.map((assignment) => [assignment.member.full_name, assignment.task.name])).toEqual([
      ["Abel A", "Sweeping"],
      ["Blessing B", "Mopping"],
      ["Caroline C", "Washing Restroom"],
    ]);
  });

  it("returns the active group index for each week", () => {
    expect(activeGroupRotationIndexForWeek(0, 3)).toBe(0);
    expect(activeGroupRotationIndexForWeek(1, 3)).toBe(1);
    expect(activeGroupRotationIndexForWeek(2, 3)).toBe(2);
    expect(activeGroupRotationIndexForWeek(3, 3)).toBe(0);
  });

  it("returns null when a group is off duty this week", () => {
    expect(groupTurnForWeek(1, 0, 3)).toBeNull();
    expect(groupTurnForWeek(2, 0, 3)).toBeNull();
    expect(groupTurnForWeek(3, 0, 3)).toBe(1);
  });
});