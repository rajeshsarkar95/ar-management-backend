const FinanceTransaction = require('../models/FinanceTransaction');

const VALID_TYPES = ['income', 'expense'];
const VALID_METHODS = ['cash', 'online', 'cheque', 'dd', 'bank-transfer'];

function transactionPayload(body, partial = false) {
  const payload = {};
  if (!partial || Object.prototype.hasOwnProperty.call(body, 'type')) {
    if (!VALID_TYPES.includes(body.type)) return null;
    payload.type = body.type;
  }
  for (const key of ['description', 'category']) {
    if (!partial || Object.prototype.hasOwnProperty.call(body, key)) {
      if (typeof body[key] !== 'string' || !body[key].trim() || body[key].trim().length > (key === 'category' ? 80 : 160)) return null;
      payload[key] = body[key].trim();
    }
  }
  if (!partial || Object.prototype.hasOwnProperty.call(body, 'amount')) {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) return null;
    payload.amount = amount;
  }
  if (!partial || Object.prototype.hasOwnProperty.call(body, 'date')) {
    const date = new Date(body.date);
    if (!body.date || Number.isNaN(date.getTime())) return null;
    payload.date = date;
  }
  if (Object.prototype.hasOwnProperty.call(body, 'method')) {
    if (!VALID_METHODS.includes(body.method)) return null;
    payload.method = body.method;
  }
  for (const key of ['reference', 'notes']) {
    if (Object.prototype.hasOwnProperty.call(body, key)) {
      if (typeof body[key] !== 'string' || body[key].length > (key === 'notes' ? 500 : 100)) return null;
      payload[key] = body[key].trim();
    }
  }
  return payload;
}

exports.list = async (req, res) => {
  const filter = {};
  if (VALID_TYPES.includes(req.query.type)) filter.type = req.query.type;
  if (req.query.from || req.query.to) {
    filter.date = {};
    if (req.query.from && !Number.isNaN(new Date(req.query.from).getTime())) filter.date.$gte = new Date(req.query.from);
    if (req.query.to && !Number.isNaN(new Date(req.query.to).getTime())) {
      const end = new Date(req.query.to);
      end.setHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }
  const transactions = await FinanceTransaction.find(filter).populate('recordedBy', 'name').sort({ date: -1, createdAt: -1 });
  res.json({ success: true, count: transactions.length, data: transactions });
};

exports.create = async (req, res) => {
  const payload = transactionPayload(req.body ?? {});
  if (!payload) return res.status(400).json({ success: false, message: 'Enter valid income or expense details.' });
  payload.recordedBy = req.user?._id;
  const transaction = await FinanceTransaction.create(payload);
  res.status(201).json({ success: true, data: transaction });
};

exports.update = async (req, res) => {
  const payload = transactionPayload(req.body ?? {});
  if (!payload) return res.status(400).json({ success: false, message: 'Enter valid income or expense details.' });
  const transaction = await FinanceTransaction.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
  if (!transaction) return res.status(404).json({ success: false, message: 'Finance entry not found.' });
  res.json({ success: true, data: transaction });
};

exports.remove = async (req, res) => {
  const transaction = await FinanceTransaction.findByIdAndDelete(req.params.id);
  if (!transaction) return res.status(404).json({ success: false, message: 'Finance entry not found.' });
  res.json({ success: true, message: 'Finance entry deleted.' });
};
