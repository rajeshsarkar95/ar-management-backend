const FeeStructure = require('../models/FeeStructure');
const FeeCategory = require('../models/FeeCategory');
const Fee = require('../models/Fee');
const Student = require('../models/Student');

const DEFAULT_CATEGORIES = ['tuition', 'admission', 'exam', 'transport', 'hostel', 'library', 'sports', 'annual', 'other'];

function validStructure(body) {
  const amount = Number(body.amount);
  const dueDay = Number(body.dueDay ?? 10);
  return typeof body.class === 'string' && /^[a-f\d]{24}$/i.test(body.class)
    && typeof body.session === 'string' && body.session.trim().length > 0
    && typeof body.feeType === 'string' && body.feeType.trim().length > 0 && body.feeType.trim().length <= 80
    && Number.isFinite(amount) && amount > 0
    && ['monthly', 'annual', 'one-time'].includes(body.frequency ?? 'monthly')
    && Number.isInteger(dueDay) && dueDay >= 1 && dueDay <= 28
    && (body.description === undefined || (typeof body.description === 'string' && body.description.length <= 300));
}

exports.listStructures = async (req, res) => {
  const structures = await FeeStructure.find().populate('class', 'name section').sort({ session: -1, feeType: 1 });
  res.json({ success: true, count: structures.length, data: structures });
};

exports.createStructure = async (req, res) => {
  if (!validStructure(req.body ?? {})) {
    return res.status(400).json({ success: false, message: 'Enter a valid class, session, fee category, positive amount, and billing frequency.' });
  }
  const duplicate = await FeeStructure.exists({
    class: req.body.class,
    session: req.body.session.trim(),
    feeType: req.body.feeType.trim().toLowerCase(),
  });
  if (duplicate) return res.status(409).json({ success: false, message: 'A fee structure for this class, session, and category already exists.' });
  const structure = await FeeStructure.create({
    ...req.body,
    session: req.body.session.trim(),
    feeType: req.body.feeType.trim().toLowerCase(),
    amount: Number(req.body.amount),
    dueDay: Number(req.body.dueDay ?? 10),
  });
  await structure.populate('class', 'name section');
  res.status(201).json({ success: true, data: structure });
};

exports.updateStructure = async (req, res) => {
  if (!validStructure(req.body ?? {})) {
    return res.status(400).json({ success: false, message: 'Enter valid fee structure details.' });
  }
  const duplicate = await FeeStructure.exists({
    _id: { $ne: req.params.id },
    class: req.body.class,
    session: req.body.session.trim(),
    feeType: req.body.feeType.trim().toLowerCase(),
  });
  if (duplicate) return res.status(409).json({ success: false, message: 'A fee structure for this class, session, and category already exists.' });
  const structure = await FeeStructure.findByIdAndUpdate(req.params.id, {
    ...req.body,
    session: req.body.session.trim(),
    feeType: req.body.feeType.trim().toLowerCase(),
    amount: Number(req.body.amount),
    dueDay: Number(req.body.dueDay ?? 10),
  }, { new: true, runValidators: true }).populate('class', 'name section');
  if (!structure) return res.status(404).json({ success: false, message: 'Fee structure not found.' });
  res.json({ success: true, data: structure });
};

exports.deleteStructure = async (req, res) => {
  const structure = await FeeStructure.findByIdAndDelete(req.params.id);
  if (!structure) return res.status(404).json({ success: false, message: 'Fee structure not found.' });
  res.json({ success: true, message: 'Fee structure deleted.' });
};

exports.generateFees = async (req, res) => {
  const structure = await FeeStructure.findById(req.params.id);
  if (!structure) return res.status(404).json({ success: false, message: 'Fee structure not found.' });
  const { billingPeriod } = req.body ?? {};
  if (typeof billingPeriod !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(billingPeriod)) {
    return res.status(400).json({ success: false, message: 'Select a valid billing month in YYYY-MM format.' });
  }
  const [year, month] = billingPeriod.split('-').map(Number);
  const dueDate = new Date(Date.UTC(year, month - 1, structure.dueDay));
  const students = await Student.find({ class: structure.class }).select('_id class session');
  if (!students.length) {
    return res.status(400).json({ success: false, message: 'No students are currently assigned to this class.' });
  }
  const dueDayStart = new Date(Date.UTC(year, month - 1, structure.dueDay));
  const dueDayEnd = new Date(Date.UTC(year, month - 1, structure.dueDay + 1));
  const existingFilter = {
    class: structure.class,
    session: structure.session,
    feeType: structure.feeType,
    student: { $in: students.map((student) => student._id) },
  };
  if (structure.frequency === 'monthly') existingFilter.dueDate = { $gte: dueDayStart, $lt: dueDayEnd };
  const existing = await Fee.find(existingFilter).select('student');
  const existingStudentIds = new Set(existing.map((fee) => String(fee.student)));
  const isOverdue = dueDate < new Date();
  const newFees = students
    .filter((student) => !existingStudentIds.has(String(student._id)))
    .map((student) => ({
      student: student._id,
      class: structure.class,
      session: structure.session,
      feeType: structure.feeType,
      description: structure.description,
      totalAmount: structure.amount,
      dueDate,
      status: isOverdue ? 'overdue' : 'pending',
    }));
  if (newFees.length) {
    await Fee.insertMany(newFees, { ordered: false });
  }
  res.status(201).json({
    success: true,
    message: `Generated ${newFees.length} fee records; skipped ${students.length - newFees.length} existing records.`,
    data: { created: newFees.length, skipped: students.length - newFees.length, dueDate },
  });
};

exports.listCategories = async (req, res) => {
  const custom = await FeeCategory.find().sort({ name: 1 }).lean();
  const categories = [
    ...DEFAULT_CATEGORIES.map((name) => ({ id: name, name, isDefault: true })),
    ...custom.map(({ _id, name }) => ({ id: String(_id), name, isDefault: false })),
  ].filter((item, index, all) => all.findIndex((other) => other.name.toLowerCase() === item.name.toLowerCase()) === index);
  res.json({ success: true, data: categories });
};

exports.createCategory = async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name || name.length > 80) return res.status(400).json({ success: false, message: 'Category name must be between 1 and 80 characters.' });
  const key = name.toLowerCase();
  if (DEFAULT_CATEGORIES.includes(key)) return res.status(409).json({ success: false, message: 'That fee category already exists.' });
  const category = await FeeCategory.findOneAndUpdate(
    { key },
    { $setOnInsert: { name, key } },
    { new: true, upsert: true, runValidators: true }
  );
  res.status(201).json({ success: true, data: category });
};

exports.deleteCategory = async (req, res) => {
  const category = await FeeCategory.findById(req.params.id);
  if (!category) return res.status(404).json({ success: false, message: 'Custom fee category not found.' });
  const inUse = await Fee.exists({ feeType: category.key });
  const inStructure = await FeeStructure.exists({ feeType: category.key });
  if (inUse || inStructure) return res.status(409).json({ success: false, message: 'This category is used by fee records or structures and cannot be deleted.' });
  await category.deleteOne();
  res.json({ success: true, message: 'Fee category deleted.' });
};
