const { ApiError } = require("../utils/reportHttp");

function reportAuth(req, res, next) {
  if (req.user) {
    const { id, _id, name, username, email } = req.user;
    const key = String(_id || id || email || username || name || "");
    if (!key) return next(new ApiError(401, "Please sign in."));
    req.reportUser = { key, name: name || username || email || "User" };
    return next();
  }
  if (process.env.REPORTHUB_ALLOW_ANONYMOUS === "true") {
    req.reportUser = { key: "anonymous", name: "Anonymous" };
    return next();
  }
  next(new ApiError(401, "Please sign in."));
}

module.exports = reportAuth;
