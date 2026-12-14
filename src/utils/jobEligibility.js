// A date-only deadline is inclusive through the end of that UTC day.
// With no known deadline, moderators control removal via approval status.
export function isActive(row, today = new Date().toISOString().slice(0, 10)) {
  return row.status === "approved" && (!row.closing_date || row.closing_date >= today);
}

export function hasHeadlineAndEmployer(row) {
  return Boolean((row.posting_title?.trim() || row.title?.trim()) && row.company?.trim());
}

export function isIndexable(row) {
  return hasHeadlineAndEmployer(row) && Boolean(row.description?.trim());
}
