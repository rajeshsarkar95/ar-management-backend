const Student = require('../models/Student');
const StudentRecord = require('../models/StudentRecord');
const Class = require('../models/Class');
const { getPagination } = require('../utils/helpers');
const { randomBytes } = require('crypto');
const { uploadBuffer, getFileUrl, deleteFile } = require('../utils/cloudinary');

exports.getStudents = async (req, res, next) => {
  try {
    const {page,limit,skip} = getPagination(req);
    const {
      search,
      class: classId,
      status,
      feeStatus,
      gender,
      session,
      category,
      sortBy,
      order,
    } = req.query;
    const filter = {isDeleted:false};
    if (classId)   filter.class     = classId;
    if (status)    filter.status    = status;
    if (feeStatus) filter.feeStatus = feeStatus;
    if (gender)    filter.gender    = gender;
    if (session)   filter.session   = session;
    if (category)  filter.category  = category;
    if (search){
      filter.$or = [
        { name:              { $regex: search, $options: 'i' } },
        { rollNumber:        { $regex: search, $options: 'i' } },
        { admissionNumber:   { $regex: search, $options: 'i' } },
        { studentNumber:     { $regex: search, $options: 'i' } },
        { 'guardian.phone':  { $regex: search, $options: 'i' } },
        { 'guardian.name':   { $regex: search, $options: 'i' } },
      ];
    }
    const sortField = sortBy || 'rollNumber';
    const sortOrder = order === 'desc' ? -1 : 1;
    const [students, total] = await Promise.all([
      Student.find(filter)
        .populate('class', 'name section')
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit)
        .lean({ virtuals: true }),
      Student.countDocuments(filter),
    ]);
    res.json({
      success: true,
      count:   students.length,
      total,
      page,
      pages:Math.ceil(total / limit),
      data:students,
    });
  } catch (error) {
    next(error);
  }
};
exports.getStudent = async (req,res,next) => {
  try {
    const student = await Student.findOne({
      _id:req.params.id,
      isDeleted:false,
    })
      .populate('class','name section')
      .lean({ virtuals:true});
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }
    res.json({ success: true, data: student });
  } catch (error){
    next(error);
  }
};
exports.createStudent = async (req, res, next) => {
  try {
    if (req.file) {
      req.body.photo = `${process.env.BASE_URL || ''}/uploads/photos/${req.file.filename}`;
    }
    const student = await Student.create(req.body);
    const populated = await Student.findById(student._id)
      .populate('class','name section')
      .lean({ virtuals:true});
    res.status(201).json({
      success:true,
      message:'Student created successfully.',
      data:populated,
    });
  } catch (error) {
    next(error);
  }
};
exports.updateStudent = async (req, res, next) => {
  try {
    if (req.file) {
      req.body.photo = `${process.env.BASE_URL || ''}/uploads/photos/${req.file.filename}`;
    }
    const student = await Student.findOne({
      _id:       req.params.id,
      isDeleted: false,
    });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }
    Object.assign(student, req.body);
    await student.save();
    const updated = await Student.findById(student._id)
      .populate('class', 'name section')
      .lean({ virtuals: true });
    res.json({
      success: true,
      message: 'Student updated successfully.',
      data:    updated,
    });
  } catch (error) {
    next(error);
  }
};
exports.deleteStudent = async (req, res, next) => {
  try {
    const student = await Student.findOne({
      _id:       req.params.id,
      isDeleted: false,
    });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }
    student.isDeleted = true;
    await student.save();
    res.json({ success: true, message: 'Student deleted successfully.' });
  } catch (error){
    next(error);
  }
};
exports.getStudentsByClass = async (req,res,next) => {
  try {
    const students = await Student.find({
      class:     req.params.classId,
      status:    'active',
      isDeleted: false,
    })
      .populate('class', 'name section')
      .sort({ rollNumber: 1 })
      .lean({ virtuals: true });

    res.json({
      success: true,
      count:   students.length,
      data:    students,
    });
  } catch (error) {
    next(error);
  }
};
exports.getStats = async (req,res,next) => {
  try {
    const baseFilter = { isDeleted: false };
    const [
      total,
      active,
      feeRaw,
      statusRaw,
      genderRaw,
      categoryRaw,
    ] = await Promise.all([
      Student.countDocuments(baseFilter),
      Student.countDocuments({ ...baseFilter, status: 'active' }),
      Student.aggregate([
        { $match: baseFilter },
        { $group: { _id: '$feeStatus', count: { $sum: 1 } } },
      ]),
      Student.aggregate([
        { $match: baseFilter },
        { $group: {_id: '$status',count: { $sum: 1 } } },
      ]),
      Student.aggregate([
        { $match:baseFilter},
        { $group: { _id: '$gender',count: { $sum: 1 } } },
      ]),
      Student.aggregate([
        { $match:baseFilter },
        { $group:{_id:'$category',count: { $sum: 1 } } },
      ]),
    ]);
    const toMap = (arr) =>
    arr.reduce((acc, item) => { acc[item._id] = item.count; return acc; }, {});
    res.json({
      success: true,
      data:{
        total,
        active,
        feeBreakdown:toMap(feeRaw),
        statusBreakdown:toMap(statusRaw),
        genderBreakdown:toMap(genderRaw),
        categoryBreakdown:toMap(categoryRaw),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getStudentRecords = async (req, res) => {
  const { type } = req.query;
  const filter = { student: req.params.id };
  if (type) filter.type = type;
  const records = await StudentRecord.find(filter)
    .populate('fromClass toClass', 'name section')
    .sort({ date: -1, createdAt: -1 });
  res.json({ success: true, count: records.length, data: records });
};

exports.getAllStudentRecords = async (req, res) => {
  const { type } = req.query;
  const filter = {};
  if (type) filter.type = type;
  const records = await StudentRecord.find(filter)
    .populate('student', 'name rollNumber studentNumber')
    .populate('fromClass toClass', 'name section')
    .sort({ date: -1, createdAt: -1 });
  res.json({ success: true, count: records.length, data: records });
};

exports.createStudentRecord = async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });
  const record = await StudentRecord.create({
    ...req.body,
    student: student._id,
    createdBy: req.user.id,
    ...(req.body.type === 'leaving-certificate' && req.body.status === 'issued'
      ? { issuedAt: new Date() }
      : {}),
  });
  res.status(201).json({ success: true, data: record });
};

exports.uploadStudentDocument = async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'Choose a document to upload.' });
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });
  const uploaded = await uploadBuffer(req.file.buffer, {
    folder: `students/${student._id}/documents`,
    public_id: randomBytes(12).toString('hex'),
    resource_type: 'image',
    type: 'authenticated',
    allowed_formats: ['pdf', 'jpg', 'png', 'webp'],
  });
  try {
    const record = await StudentRecord.create({
      student: student._id,
      type: 'document',
      title: (req.body.title || req.file.originalname).trim(),
      description: req.body.description,
      date: req.body.date || new Date(),
      fileName: req.file.originalname,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      filePublicId: uploaded.public_id,
      fileFormat: uploaded.format,
      createdBy: req.user.id,
    });
    record.fileUrl = `/students/records/${record._id}/file`;
    await record.save();
    return res.status(201).json({ success: true, data: record });
  } catch (error) {
    try {
      await deleteFile(uploaded.public_id);
    } catch (cleanupError) {
      console.error('Failed to remove an orphaned student document:', cleanupError.message);
    }
    throw error;
  }
};

exports.replaceStudentDocument = async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'Choose a document to upload.' });
  const record = await StudentRecord.findById(req.params.recordId);
  if (!record || record.type !== 'document') {
    return res.status(404).json({ success: false, message: 'Student document not found.' });
  }
  const uploaded = await uploadBuffer(req.file.buffer, {
    folder: `students/${record.student}/documents`,
    public_id: randomBytes(12).toString('hex'),
    resource_type: 'image',
    type: 'authenticated',
    allowed_formats: ['pdf', 'jpg', 'png', 'webp'],
  });
  const previousPublicId = record.filePublicId;
  record.title = (req.body.title || req.file.originalname).trim();
  record.description = req.body.description ?? record.description;
  record.date = req.body.date || record.date;
  record.fileName = req.file.originalname;
  record.fileType = req.file.mimetype;
  record.fileSize = req.file.size;
  record.filePublicId = uploaded.public_id;
  record.fileFormat = uploaded.format;
  try {
    await record.save();
  } catch (error) {
    try {
      await deleteFile(uploaded.public_id);
    } catch (cleanupError) {
      console.error('Failed to remove an orphaned replacement student document:', cleanupError.message);
    }
    throw error;
  }
  if (previousPublicId) await deleteFile(previousPublicId);
  res.json({ success: true, data: record });
};

exports.getStudentDocument = async (req, res) => {
  const record = await StudentRecord.findOne({ _id: req.params.recordId, type: 'document' });
  if (!record?.filePublicId) {
    return res.status(404).json({ success: false, message: 'Uploaded document not found.' });
  }
  res.set('Cache-Control', 'no-store');
  res.redirect(getFileUrl(record.filePublicId, record.fileFormat));
};

exports.updateStudentRecord = async (req, res) => {
  const record = await StudentRecord.findById(req.params.recordId);
  if (!record) return res.status(404).json({ success: false, message: 'Student record not found.' });
  for (const field of ['title', 'description', 'date', 'fileUrl', 'status']) {
    if (req.body?.[field] !== undefined) record[field] = req.body[field];
  }
  if (record.type === 'leaving-certificate' && record.status === 'issued' && !record.issuedAt) {
    record.issuedAt = new Date();
  }
  await record.save();
  res.json({ success: true, data: record });
};

exports.deleteStudentRecord = async (req, res) => {
  const record = await StudentRecord.findById(req.params.recordId);
  if (!record) return res.status(404).json({ success: false, message: 'Student record not found.' });
  if (record.filePublicId) await deleteFile(record.filePublicId);
  await record.deleteOne();
  res.json({ success: true, message: 'Student record deleted.' });
};

exports.transferStudent = async (req, res) => {
  const { classId, section, session, date, notes } = req.body ?? {};
  if (!classId) {
    return res.status(400).json({ success: false, message: 'Select the destination class.' });
  }
  const dbSession = await Student.startSession();
  try {
    let updatedStudent;
    await dbSession.withTransaction(async () => {
      const student = await Student.findById(req.params.id).session(dbSession);
      if (!student) {
        const error = new Error('Student not found.');
        error.statusCode = 404;
        throw error;
      }
      const previousClass = student.class;
      student.class = classId;
      student.section = section || student.section;
      student.session = session || student.session;
      student.status = 'active';
      await student.save({ session: dbSession });
      await StudentRecord.create([{
        student: student._id,
        type: 'transfer',
        title: 'Class transfer',
        description: notes,
        date: date || new Date(),
        fromClass: previousClass,
        toClass: classId,
        session: student.session,
        createdBy: req.user.id,
      }], { session: dbSession });
      updatedStudent = student;
    });
    const populated = await Student.findById(updatedStudent._id)
      .populate('class', 'name section')
      .lean({ virtuals: true });
    res.json({ success: true, message: 'Student transferred successfully.', data: populated });
  } finally {
    await dbSession.endSession();
  }
};

exports.promoteStudents = async (req, res) => {
  const { academicYearFrom, academicYearTo, items } = req.body ?? {};
  if (!academicYearFrom || !academicYearTo || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ success: false, message: 'Provide the academic years and at least one student decision.' });
  }
  if (items.some((item) => !item?.studentId || !['promote', 'retain'].includes(item.decision) || (item.decision === 'promote' && !item.classId))) {
    return res.status(400).json({ success: false, message: 'Each promotion item needs a student, decision, and destination class when promoted.' });
  }
  if (new Set(items.map((item) => String(item.studentId))).size !== items.length) {
    return res.status(400).json({ success: false, message: 'A student can only have one promotion decision per request.' });
  }
  const dbSession = await Student.startSession();
  try {
    const records = [];
    await dbSession.withTransaction(async () => {
      for (const item of items) {
        const student = await Student.findById(item.studentId).session(dbSession);
        if (!student) {
          const error = new Error(`Student ${item.studentId} was not found.`);
          error.statusCode = 404;
          throw error;
        }
        const fromClass = student.class;
        if (item.decision === 'promote') {
          student.class = item.classId;
          const destination = await Class.findById(item.classId).session(dbSession);
          if (!destination) {
            const error = new Error('A selected destination class was not found.');
            error.statusCode = 400;
            throw error;
          }
          student.section = destination.section || '';
        }
        student.session = academicYearTo;
        await student.save({ session: dbSession });
        records.push({
          student: student._id,
          type: 'promotion',
          title: item.decision === 'promote' ? 'Student promoted' : 'Student retained',
          description: `${academicYearFrom} to ${academicYearTo}`,
          date: new Date(),
          fromClass,
          toClass: student.class,
          session: academicYearTo,
          decision: item.decision,
          status: item.decision === 'promote' ? 'promoted' : 'retained',
          createdBy: req.user.id,
        });
      }
      await StudentRecord.insertMany(records, { session: dbSession });
    });
    res.json({ success: true, message: 'Student promotion decisions saved.', count: records.length });
  } finally {
    await dbSession.endSession();
  }
};