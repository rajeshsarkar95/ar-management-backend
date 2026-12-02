const Result = require('../models/Result');

function calculatedMarks(marksObtained, totalMarks) {
  const percentage = Number(((marksObtained / totalMarks) * 100).toFixed(2));
  const grade = percentage >= 90 ? 'A+'
    : percentage >= 80 ? 'A'
      : percentage >= 70 ? 'B+'
        : percentage >= 60 ? 'B'
          : percentage >= 50 ? 'C+'
            : percentage >= 40 ? 'C'
              : percentage >= 33 ? 'D'
                : 'F';
  return {
    percentage,
    isPassed: marksObtained >= totalMarks * 0.33,
    grade,
  };
}

exports.getResults = async (req, res) => {
  const { examId, classId, studentId } = req.query;
  const filter = {};
  if (examId)    filter.exam    = examId;
  if (classId)   filter.class   = classId;
  if (studentId) filter.student = studentId;

  const results = await Result.find(filter)
    .populate('student','name rollNumber').populate('exam','name examDate')
    .populate('subject','name').populate('class','name section')
    .sort({ marksObtained: -1 });

  res.json({ success: true, count: results.length, data: results });
};

exports.createResult = async (req, res) => {
  req.body.enteredBy = req.user.id;
  const result = await Result.create(req.body);
  res.status(201).json({ success: true, data: result });
};

exports.bulkCreateResults = async (req, res) => {
  const { results } = req.body ?? {};
  if (!Array.isArray(results) || results.length === 0 || results.some(r => !r || typeof r !== 'object')) {
    return res.status(400).json({ success: false, message: 'Provide at least one result to create.' });
  }
  if (results.some(r => {
    const marks = Number(r.marksObtained);
    const total = Number(r.totalMarks);
    return !Number.isFinite(marks) || marks < 0 || !Number.isFinite(total) || total <= 0 || marks > total;
  })) {
    return res.status(400).json({ success: false, message: 'Every result must have valid marks and total marks.' });
  }
  const docs = results.map(r => ({
    ...r,
    ...calculatedMarks(Number(r.marksObtained), Number(r.totalMarks)),
    enteredBy: req.user.id,
  }));
  const created = await Result.insertMany(docs, { ordered: false });
  res.status(201).json({ success: true, count: created.length, data: created });
};

exports.updateResult = async (req, res) => {
  const result = await Result.findById(req.params.id);
  if (!result) return res.status(404).json({ success: false, message: 'Result not found.' });
  const editableFields = ['marksObtained', 'totalMarks', 'theoryMarks', 'practicalMarks', 'remarks'];
  for (const field of editableFields) {
    if (req.body?.[field] !== undefined) result[field] = req.body[field];
  }
  await result.save();
  res.json({ success: true, data: result });
};

exports.getStudentReport = async (req, res) => {
  const results = await Result.find({ student: req.params.studentId })
    .populate('exam subject class').sort({ createdAt: -1 });
  const avg = results.length ? (results.reduce((a,r) => a + r.percentage, 0) / results.length).toFixed(1) : 0;
  res.json({ success: true, data: { results, average: avg } });
};
