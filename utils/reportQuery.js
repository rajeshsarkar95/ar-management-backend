const { CATEGORIES, STATUSES } = require("./reportConstants");
const { ApiError } = require("./reportHttp");

const SORT_FIELDS = {
  id: "seq", name: "name", category: "category", author: "author",
  createdAt: "createdAt", updatedAt: "updatedAt", status: "status",
  views: "views", downloads: "downloads",
};

function text(query, key) {
  const value = query[key];
  if (value === undefined || value === "") return undefined;
  if (typeof value !== "string") throw new ApiError(400, `Invalid ${key}.`);
  return value.trim();
}

function oneOf(query, key, allowed) {
  const value = text(query, key);
  if (value && !allowed.includes(value)) {
    throw new ApiError(400, `Invalid ${key}. Allowed: ${allowed.join(", ")}.`);
  }
  return value;
}

function date(query, key) {
  const value = text(query, key);
  if (!value) return undefined;
  const ms = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== value) {
    throw new ApiError(400, `Invalid ${key}. Use YYYY-MM-DD.`);
  }
  return value;
}

function positiveInt(query, key, fallback, max) {
  const value = text(query, key);
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max) {
    throw new ApiError(400, `${key} must be a whole number from 1 to ${max}.`);
  }
  return n;
}

function buildQuery(query) {
  const filter = {};
  const q = text(query, "q");
  const category = oneOf(query, "category", CATEGORIES);
  const status = oneOf(query, "status", STATUSES);
  const from = date(query, "from");
  const to = date(query, "to");
  const updatedFrom = date(query, "updatedFrom");
  const sortKey = oneOf(query, "sort", Object.keys(SORT_FIELDS)) || "createdAt";
  const direction = oneOf(query, "order", ["asc", "desc"]) === "asc" ? 1 : -1;

  if (category) filter.category = category;
  if (status) filter.status = status;
  if (from || to) {
    filter.createdAt = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
  }
  if (updatedFrom) filter.updatedAt = { $gte: updatedFrom };
  if (q) {
    const pattern = new RegExp(q.slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = ["reportId", "name", "author", "category", "status"].map((f) => ({ [f]: pattern }));
  }

  const sort = { [SORT_FIELDS[sortKey]]: direction };
  if (sortKey !== "id") sort.seq = -1; 
  return { filter, sort };
}

module.exports = { buildQuery, positiveInt, text };
