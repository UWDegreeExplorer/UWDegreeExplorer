/**
 * Transcript parsing — pure functions, no I/O.
 */

/** A course code in canonical "SUBJECT CATALOG" form, e.g. "CS 135". */
export type CourseCode = string;

/**
 * Extracts course codes from free-form transcript text, one per line.
 * The first "SUBJECT CATALOG" match on each line wins.
 */
export function parseTranscriptText(transcriptText: string): CourseCode[] {
  const codes: CourseCode[] = [];
  for (const line of transcriptText.split("\n")) {
    const match = line.match(/([A-Z]{2,})\s*(\d+[A-Z]*)/);
    if (match) codes.push(`${match[1]} ${match[2]}`);
  }
  return codes;
}

export function splitCourseCode(code: CourseCode): { subject: string; catalog: string } {
  const [subject, catalog] = code.split(" ");
  return { subject: subject!, catalog: catalog! };
}

const NON_COURSE_TOKENS = ["GPA", "TERM", "LEVEL", "FALL", "WINTER", "SPRING", "SUMMER"];

/**
 * Turns raw text extracted from an official transcript PDF into editor text:
 * one unique "SUBJECT CATALOG 0.50" line per course found.
 */
export function transcriptPdfTextToEditorText(pdfText: string): string {
  const regex = /\b([A-Z]{2,10})\s+(\d{1,3}[A-Z]?)\b/g;
  const found: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(pdfText)) !== null) {
    const subject = match[1]!;
    if (NON_COURSE_TOKENS.includes(subject)) continue;
    found.push(`${subject} ${match[2]} 0.50`);
  }
  return Array.from(new Set(found)).join("\n");
}
