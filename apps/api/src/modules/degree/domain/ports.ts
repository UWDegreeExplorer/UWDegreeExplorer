/**
 * Ports: what the degree module's use cases need from the outside world.
 * Implemented in ../infrastructure, replaced with fakes in unit tests.
 */
import type { CourseInput, Program } from "@workspace/planner-engine/degree-audit";

export interface ProgramRepository {
  list(): Promise<Array<{ slug: string; label: string }>>;
  findBySlug(slug: string): Promise<Program | null>;
  findBySlugs(slugs: string[]): Promise<Program[]>;
}

/** Resolves course codes to the facts the audit engine needs. */
export interface CourseFacts {
  describe(courseCode: string): Promise<CourseInput>;
}

export interface AuditState {
  programSlugs: string[];
  transcriptText: string;
  assignments: Record<string, string[]>;
  options: Record<string, unknown>;
}

export interface AuditStateRepository {
  load(userId: number): Promise<(AuditState & { userId: number; updatedAt: Date }) | null>;
  save(userId: number, state: AuditState): Promise<void>;
}
