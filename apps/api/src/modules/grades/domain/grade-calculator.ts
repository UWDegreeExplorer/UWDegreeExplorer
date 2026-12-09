/**
 * Pure hierarchical weighted grade calculation. Zero I/O.
 */
export interface GradeComponentNode {
  id: number;
  courseGradeId: number;
  parentId: number | null;
  weight: number | null;
  score: number | null;
  isLeaf: boolean;
}

export interface CourseGradeSummary {
  currentGrade: number;
  totalWeight: number;
}

export function calculateCourseGradeSummary(
  nodes: readonly GradeComponentNode[],
  courseGradeId: number,
): CourseGradeSummary {
  const courseNodes = nodes.filter((n) => n.courseGradeId === courseGradeId);

  const solve = (parentId: number | null): number => {
    let sum = 0;
    const children = courseNodes.filter((n) => n.parentId === parentId);
    for (const child of children) {
      const weightRatio = (child.weight || 0) / 100;
      if (child.isLeaf) {
        sum += (child.score || 0) * weightRatio;
      } else {
        sum += solve(child.id) * weightRatio;
      }
    }
    return sum;
  };

  const totalWeight = courseNodes
    .filter((n) => n.parentId === null)
    .reduce((acc, curr) => acc + (curr.weight || 0), 0);

  return {
    currentGrade: solve(null),
    totalWeight,
  };
}
