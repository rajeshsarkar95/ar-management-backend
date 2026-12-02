const CATEGORIES = [
  "Academic Reports",
  "Attendance Reports",
  "Financial Reports",
  "Performance Reports",
];
const STATUSES = ["Published", "Draft", "Pending Review", "Archived", "Rejected"];
const ACTIVITY_TYPES = ["created", "updated", "published", "approved", "deleted", "downloaded"];

function today() {
  return new Date().toISOString().slice(0, 10);
}

module.exports = { CATEGORIES, STATUSES, ACTIVITY_TYPES, today };
