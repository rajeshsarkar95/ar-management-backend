const HEADERS = [
  "Report ID", "Report Name", "Category", "Author", "Created Date",
  "Last Updated", "Status", "Views", "Downloads",
];

function cell(value) {
  let text = String(value == null ? "" : value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function toCsv(reports) {
  const rows = reports.map((r) => [
    r.id, r.name, r.category, r.author, r.createdAt,
    r.updatedAt, r.status, r.views, r.downloads,
  ]);
  return `\uFEFF${[HEADERS, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}`;
}

module.exports = { toCsv };
