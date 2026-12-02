const Department = require('../models/Department');
const Staff = require('../models/Staff');
const Teacher = require('../models/Teacher');

exports.list = async (_req, res) => {
  const departments = await Department.find().sort({ name: 1 });
  res.json({ success: true, count: departments.length, data: departments });
};

exports.create = async (req, res) => {
  const department = await Department.create(req.body);
  res.status(201).json({ success: true, data: department });
};

exports.update = async (req, res) => {
  const existing = await Department.findById(req.params.id);
  if (!existing) return res.status(404).json({ success: false, message: 'Department not found.' });
  if (req.body.name && req.body.name.trim() !== existing.name) {
    const [staffCount, teacherCount] = await Promise.all([
      Staff.countDocuments({ department: existing.name }),
      Teacher.countDocuments({ department: existing.name }),
    ]);
    if (staffCount + teacherCount) {
      return res.status(409).json({
        success: false,
        message: 'Cannot rename a department while employees are assigned to it.',
      });
    }
  }
  const department = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  res.json({ success: true, data: department });
};

exports.remove = async (req, res) => {
  const department = await Department.findById(req.params.id);
  if (!department) return res.status(404).json({ success: false, message: 'Department not found.' });
  const [staffCount, teacherCount] = await Promise.all([
    Staff.countDocuments({ department: department.name }),
    Teacher.countDocuments({ department: department.name }),
  ]);
  if (staffCount + teacherCount) {
    return res.status(409).json({
      success: false,
      message: `Cannot delete this department while ${staffCount + teacherCount} employee record(s) still reference it.`,
    });
  }
  await department.deleteOne();
  res.json({ success: true, message: 'Department deleted.' });
};
