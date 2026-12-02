const EmployeeRecord = require('../models/EmployeeRecord');
const Staff = require('../models/Staff');
const Teacher = require('../models/Teacher');

async function findEmployee(employeeType, employeeId) {
  return employeeType === 'teacher'
    ? Teacher.findById(employeeId)
    : employeeType === 'staff'
      ? Staff.findById(employeeId)
      : null;
}

exports.list = async (req, res) => {
  const { recordType, employeeType, employeeId, month } = req.query;
  const filter = {};
  if (recordType) filter.recordType = recordType;
  if (employeeType) filter.employeeType = employeeType;
  if (employeeId) filter.employeeId = employeeId;
  if (month) filter.month = month;
  const records = await EmployeeRecord.find(filter).sort({ date: -1, createdAt: -1 });
  res.json({ success: true, count: records.length, data: records });
};

exports.create = async (req, res) => {
  const {
    employeeType, employeeId, recordType, date, startDate, endDate,
    title, description, status, amount, allowances, deductions, rating,
  } = req.body ?? {};
  if (!employeeType || !employeeId || !recordType) {
    return res.status(400).json({ success: false, message: 'Select an employee and record type.' });
  }
  const employee = await findEmployee(employeeType, employeeId);
  if (!employee) return res.status(404).json({ success: false, message: 'Employee not found.' });
  if (recordType === 'payroll') {
    return res.status(400).json({ success: false, message: 'Use the payroll run action to create payroll records.' });
  }
  if (['salary', 'attendance', 'leave', 'evaluation'].indexOf(recordType) === -1) {
    return res.status(400).json({ success: false, message: 'Unsupported employee record type.' });
  }
  if (recordType === 'leave') {
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (!startDate || !endDate || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({ success: false, message: 'Valid leave start and end dates are required.' });
    }
    if (end < start) {
      return res.status(400).json({ success: false, message: 'Leave end date cannot be before its start date.' });
    }
  }
  if (recordType === 'salary') {
    const base = Number(amount);
    const monthlyAllowances = Number(allowances ?? 0);
    const monthlyDeductions = Number(deductions ?? 0);
    if (
      [base, monthlyAllowances, monthlyDeductions].some((value) => !Number.isFinite(value) || value < 0) ||
      base + monthlyAllowances < monthlyDeductions
    ) {
      return res.status(400).json({ success: false, message: 'Salary amounts are invalid or deductions exceed gross pay.' });
    }
  }
  if (recordType === 'attendance' && ['present', 'absent', 'late'].indexOf(status) === -1) {
    return res.status(400).json({ success: false, message: 'Select a valid attendance status.' });
  }
  if (recordType === 'attendance' && Number.isNaN(new Date(date || Date.now()).getTime())) {
    return res.status(400).json({ success: false, message: 'Provide a valid attendance date.' });
  }
  if (recordType === 'evaluation' && (!Number.isFinite(Number(rating)) || Number(rating) < 1 || Number(rating) > 5)) {
    return res.status(400).json({ success: false, message: 'Evaluation rating must be between 1 and 5.' });
  }
  const document = {
    employeeType,
    employeeId,
    recordType,
    date: date || new Date(),
    startDate,
    endDate,
    title,
    description,
    status: recordType === 'leave' ? 'pending' : recordType === 'salary' ? 'active' : status,
    amount,
    allowances: allowances ?? 0,
    deductions: deductions ?? 0,
    netAmount: recordType === 'salary'
      ? Number(amount || 0) + Number(allowances || 0) - Number(deductions || 0)
      : undefined,
    rating,
    createdBy: req.user.id,
  };
  if (recordType === 'attendance') {
    const day = new Date(document.date);
    day.setHours(0, 0, 0, 0);
    document.date = day;
    const record = await EmployeeRecord.findOneAndUpdate(
      { employeeType, employeeId, recordType, date: day },
      { $set: document },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    return res.json({ success: true, data: record });
  }
  if (recordType === 'salary') {
    const record = await EmployeeRecord.findOneAndUpdate(
      { employeeType, employeeId, recordType },
      { $set: document },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    return res.json({ success: true, data: record });
  }
  const record = await EmployeeRecord.create(document);
  res.status(201).json({ success: true, data: record });
};

exports.update = async (req, res) => {
  const record = await EmployeeRecord.findById(req.params.id);
  if (!record) return res.status(404).json({ success: false, message: 'Employee record not found.' });
  if (record.recordType === 'payroll') {
    return res.status(400).json({ success: false, message: 'Payroll records can only be changed through payroll actions.' });
  }
  for (const field of ['title', 'description', 'date', 'startDate', 'endDate', 'status', 'amount', 'allowances', 'deductions', 'rating']) {
    if (req.body?.[field] !== undefined) record[field] = req.body[field];
  }
  if (record.recordType === 'leave') {
    const startDate = new Date(record.startDate);
    const endDate = new Date(record.endDate);
    if (!record.startDate || !record.endDate || Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return res.status(400).json({ success: false, message: 'Valid leave start and end dates are required.' });
    }
    if (endDate < startDate) {
      return res.status(400).json({ success: false, message: 'Leave end date cannot be before its start date.' });
    }
    record.startDate = startDate;
    record.endDate = endDate;
  }
  if (record.recordType === 'salary') {
    const base = Number(record.amount);
    const monthlyAllowances = Number(record.allowances || 0);
    const monthlyDeductions = Number(record.deductions || 0);
    if (
      [base, monthlyAllowances, monthlyDeductions].some((value) => !Number.isFinite(value) || value < 0) ||
      base + monthlyAllowances < monthlyDeductions
    ) {
      return res.status(400).json({ success: false, message: 'Salary amounts are invalid or deductions exceed gross pay.' });
    }
    record.netAmount = base + monthlyAllowances - monthlyDeductions;
  }
  if (record.recordType === 'evaluation' && (!Number.isFinite(Number(record.rating)) || Number(record.rating) < 1 || Number(record.rating) > 5)) {
    return res.status(400).json({ success: false, message: 'Evaluation rating must be between 1 and 5.' });
  }
  if (record.recordType === 'attendance' && ['present', 'absent', 'late'].indexOf(record.status) === -1) {
    return res.status(400).json({ success: false, message: 'Select a valid attendance status.' });
  }
  await record.save();
  res.json({ success: true, data: record });
};

exports.remove = async (req, res) => {
  const record = await EmployeeRecord.findById(req.params.id);
  if (!record) return res.status(404).json({ success: false, message: 'Employee record not found.' });
  if (record.recordType === 'payroll' && record.status === 'paid') {
    return res.status(409).json({ success: false, message: 'Paid payroll records cannot be deleted.' });
  }
  await record.deleteOne();
  res.json({ success: true, message: 'Employee record deleted.' });
};

exports.runPayroll = async (req, res) => {
  const { month } = req.body ?? {};
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) {
    return res.status(400).json({ success: false, message: 'Provide a payroll month in YYYY-MM format.' });
  }
  const [teachers, staff, salaries] = await Promise.all([
    Teacher.find({ status: 'Active' }).select('_id name'),
    Staff.find({ status: 'active' }).select('_id name'),
    EmployeeRecord.find({ recordType: 'salary', status: 'active' }),
  ]);
  const salaryByEmployee = new Map(salaries.map((salary) => [`${salary.employeeType}:${salary.employeeId}`, salary]));
  const employees = [
    ...teachers.map((employee) => ({ employeeType: 'teacher', employee })),
    ...staff.map((employee) => ({ employeeType: 'staff', employee })),
  ];
  const generated = [];
  const skipped = [];
  for (const { employeeType, employee } of employees) {
    const salary = salaryByEmployee.get(`${employeeType}:${employee._id}`);
    if (!salary) {
      skipped.push(employee.name);
      continue;
    }
    const payroll = await EmployeeRecord.findOneAndUpdate(
      { employeeType, employeeId: employee._id, recordType: 'payroll', month },
      {
        $setOnInsert: {
          employeeType,
          employeeId: employee._id,
          recordType: 'payroll',
          month,
          date: new Date(`${month}-01T00:00:00.000Z`),
          title: `Payroll ${month}`,
          amount: salary.amount,
          allowances: salary.allowances,
          deductions: salary.deductions,
          netAmount: salary.netAmount,
          status: 'pending',
          createdBy: req.user.id,
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    generated.push(payroll);
  }
  res.json({
    success: true,
    message: `Payroll prepared for ${generated.length} employee(s).`,
    count: generated.length,
    skipped,
    data: generated,
  });
};

exports.markPayrollPaid = async (req, res) => {
  const record = await EmployeeRecord.findOneAndUpdate(
    { _id: req.params.id, recordType: 'payroll', status: { $ne: 'paid' } },
    { $set: { status: 'paid', paidAt: new Date() } },
    { new: true, runValidators: true },
  );
  if (!record) {
    const existing = await EmployeeRecord.exists({ _id: req.params.id, recordType: 'payroll' });
    if (!existing) return res.status(404).json({ success: false, message: 'Payroll record not found.' });
    return res.status(409).json({ success: false, message: 'Payroll record has already been paid.' });
  }
  res.json({ success: true, data: record });
};
