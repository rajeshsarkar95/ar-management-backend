function toReport(doc) {
  if (!doc) return null;
  return {
    id: doc.reportId,
    reportId: doc.reportId,
    name: doc.name,
    category: doc.category,
    author: doc.author,
    status: doc.status,
    description: doc.description || "",
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    views: doc.views || 0,
    downloads: doc.downloads || 0,
    sizeMb: doc.sizeMb || 0,
    traffic: doc.traffic || {},
  };
}

function toActivity(doc) {
  if (!doc) return null;
  return {
    id: String(doc._id),
    type: doc.type,
    reportName: doc.reportName,
    user: doc.user,
    createdAt: doc.createdAt,
  };
}

module.exports = { toReport, toActivity };
