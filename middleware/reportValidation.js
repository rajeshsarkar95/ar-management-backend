const { CATEGORIES, STATUSES } = require("../utils/reportConstants");
const { ApiError } = require("../utils/reportHttp");

const LIMITS = { name: 120, author: 120, description: 500 };
const CHOICES = { category: CATEGORIES, status: STATUSES };
const FIELDS = ["name", "category", "author", "status", "description"];

function requireJson(req) {
  if (!req.is("application/json")) {
    throw new ApiError(415, "Content-Type must be application/json.");
  }
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    throw new ApiError(400, "Request body must be a JSON object.");
  }
}

const validateDraft = ({ partial }) => (req, res, next) => {
  requireJson(req);
  const draft = {};
  const errors = {};

  for (const field of FIELDS) {
    let value = req.body[field];
    if (value === undefined) {
      if (partial) continue;
      if (field === "description") value = "";
    }
    if (typeof value !== "string") {
      errors[field] = "Required text value.";
      continue;
    }
    const text = value.trim();
    if (CHOICES[field]) {
      if (!CHOICES[field].includes(text)) {
        errors[field] = `Must be one of: ${CHOICES[field].join(", ")}.`;
        continue;
      }
    } else if (field !== "description" && !text) {
      errors[field] = "Cannot be empty.";
      continue;
    } else if (text.length > LIMITS[field]) {
      errors[field] = `Maximum ${LIMITS[field]} characters.`;
      continue;
    }
    draft[field] = text;
  }

  if (Object.keys(errors).length) throw new ApiError(400, "Invalid report data.", errors);
  if (partial && !Object.keys(draft).length) {
    throw new ApiError(400, "Provide at least one field to update.");
  }
  req.draft = draft;
  next();
};

const validateIds = (req, res, next) => {
  requireJson(req);
  const { ids } = req.body;
  if (
    !Array.isArray(ids) || ids.length === 0 || ids.length > 1000 ||
    !ids.every((id) => typeof id === "string" && id)
  ) {
    throw new ApiError(400, "ids must be an array of 1 to 1000 report IDs.");
  }
  next();
};

module.exports = { validateDraft, validateIds };
