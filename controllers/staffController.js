const Staff = require('../models/Staff');

exports.list = async (req, res) => {
  const { search, status, department } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (department) filter.department = department;
  if (search) filter.$or = [
    { name: { $regex: search, $options: 'i' } },
    { employeeNumber: { $regex: search, $options: 'i' } },
    { role: { $regex: search, $options: 'i' } },
  ];
  const staff = await Staff.find(filter).sort({ name: 1 });
  res.json({ success: true, count: staff.length, data: staff });
};

exports.create = async (req, res) => {
  const staff = await Staff.create(req.body);
  res.status(201).json({ success: true, data: staff });
};

exports.update = async (req, res) => {
  const staff = await Staff.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!staff) return res.status(404).json({ success: false, message: 'Staff member not found.' });
  res.json({ success: true, data: staff });
};

exports.remove = async (req, res) => {
  const staff = await Staff.findByIdAndDelete(req.params.id);
  if (!staff) return res.status(404).json({ success: false, message: 'Staff member not found.' });
  res.json({ success: true, message: 'Staff member deleted.' });
};
