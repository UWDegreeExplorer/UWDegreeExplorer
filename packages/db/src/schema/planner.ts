import { pgTable, text, integer, serial, primaryKey, foreignKey, numeric } from "drizzle-orm/pg-core";

// Master table for courses, storing basic metadata and unit values
export const courses = pgTable("planner_courses", {
  courseId: text("course_id").primaryKey(),
  subjectCode: text("subject_code"),
  catalogNumber: text("catalog_number"),
  units: numeric("units", { precision: 3, scale: 2 }).default("0.00"),
});

// Historical versions of course data, allowing for term-specific titles and descriptions
export const courseVersions = pgTable("planner_course_versions", {
  versionId: serial("version_id").primaryKey(),
  courseId: text("course_id").references(() => courses.courseId),
  termCode: text("term_code"),
  title: text("title"),
  description: text("description"),
  requirements: text("requirements"),
  descHash: text("desc_hash"),
  reqHash: text("req_hash"),
  status: text("status").default("auto"),
});

// Specific term offerings for each course to track historical availability
export const courseOfferings = pgTable("planner_course_offerings", {
  offeringId: serial("offering_id").primaryKey(),
  courseId: text("course_id").references(() => courses.courseId),
  termCode: text("term_code"),
  courseComponent: text("course_component"),
  versionId: integer("version_id"),
}, (table) => ({
  // Named here: the generated names pass 63 characters, Postgres truncates
  // them, and every push would then drop and re-add the constraint.
  versionFk: foreignKey({
    name: "planner_course_offerings_version_fk",
    columns: [table.versionId],
    foreignColumns: [courseVersions.versionId],
  }),
}));

// Structured requirement data (prerequisites, antirequisites, etc.) linked to a course
export const courseRequirements = pgTable("planner_course_requirements", {
  courseId: text("course_id").primaryKey(),
  latestTerm: text("latest_term"),
  prereqRaw: text("prereq_raw"),
  coreqRaw: text("coreq_raw"),
  antireqRaw: text("antireq_raw"),
  levelPrereq: text("level_prereq"),
  antireqIds: text("antireq_ids"),
  coreqLogic: text("coreq_logic"),
  coreqView: text("coreq_view").default("fail"),
  prereqJson: text("prereq_json"),
  prereqIds: text("prereq_ids"),
}, (table) => ({
  // Named here: the generated names pass 63 characters, Postgres truncates
  // them, and every push would then drop and re-add the constraint.
  courseFk: foreignKey({
    name: "planner_course_requirements_course_fk",
    columns: [table.courseId],
    foreignColumns: [courses.courseId],
  }),
}));

// Mapping of subjects to their respective breadth requirement categories
export const subjectBreadth = pgTable("planner_subject_breadth", {
  // Part of the primary key, so the database already holds it NOT NULL.
  subjectCode: text("subject_code").notNull(),
  category: text("category").notNull(), // Humanities, Pure Sciences, Social Sciences, etc.
}, (table) => ({
  pk: primaryKey({ columns: [table.subjectCode, table.category] }),
}));

// 6. Communication Requirement 课程清单
export const communicationList = pgTable("planner_communication_list", {
  courseId: text("course_id").primaryKey(),
  courseCode: text("course_code").notNull(),
  listType: integer("list_type").notNull(), // 1 for List 1, 2 for List 2
}, (table) => ({
  // Named here: the generated names pass 63 characters, Postgres truncates
  // them, and every push would then drop and re-add the constraint.
  courseFk: foreignKey({
    name: "planner_communication_list_course_fk",
    columns: [table.courseId],
    foreignColumns: [courses.courseId],
  }),
}));

import { jsonb, timestamp } from "drizzle-orm/pg-core";

// 8. 学位要求表 - 存储每个专业的毕业审核规则
export const degreeRequirements = pgTable("planner_degree_requirements", {
  slug: text("slug").primaryKey(), // 唯一标识，如 2025-2026-bcs
  label: text("label").notNull(),  // 显示名称
  checklistFile: text("checklist_file"), // 对应的 PDF 文件名
  rules: jsonb("rules").notNull(), // 核心规则 JSON 数组
  createdAt: timestamp("created_at").defaultNow(),
});

