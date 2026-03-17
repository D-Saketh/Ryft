import { EmployeeScore } from '../types';

export interface TopMemberPerTechStack {
  techStack: string;
  topMembers: Array<{
    employeeId: string;
    name: string;
    average: number;
    totalTasks: number;
  }>;
}

/**
 * Compute top members per tech stack from a given EmployeeScore array.
 * This no longer imports from mock data; callers must pass data in.
 */
export const getTopMembersPerTechStack = (
  scores: (EmployeeScore & { name?: string })[],
): TopMemberPerTechStack[] => {
  const techStackMap = new Map<string, Array<{
    employeeId: string;
    name: string;
    average: number;
    totalTasks: number;
  }>>();

  scores.forEach((score) => {
    const name = score.name || score.employeeId;

    Object.entries(score.scores || {}).forEach(([tech, data]) => {
      if (data.count > 0 && data.average > 0) {
        if (!techStackMap.has(tech)) {
          techStackMap.set(tech, []);
        }

        techStackMap.get(tech)!.push({
          employeeId: score.employeeId,
          name,
          average: data.average,
          totalTasks: score.totalTasksCompleted,
        });
      }
    });
  });

  const result: TopMemberPerTechStack[] = [];

  techStackMap.forEach((members, techStack) => {
    const sortedMembers = members
      .sort((a, b) => b.average - a.average)
      .slice(0, 5);

    result.push({
      techStack,
      topMembers: sortedMembers,
    });
  });

  return result.sort((a, b) => b.topMembers.length - a.topMembers.length);
};
