const Fee     = require('../models/Fee');
const Student = require('../models/Student');
const Class   = require('../models/Class');   
const SmsLog  = require('../models/SmsLog');

const { sendSMS } = require('../utils/smsService');
const { generateReceiptNo } = require('../utils/helpers');

const validFeeType = (value) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 80;

exports.getFees = async (req,res)=>{
  try {                                         
    const {classId,status,studentId,session} = req.query;
    const filter = {};
    if (classId)   filter.class   = classId;
    if (status)    filter.status  = status;
    if (studentId) filter.student = studentId;
    if (session)   filter.session = session;
    const fees = await Fee.find(filter)
      .populate('student','name rollNumber guardian')
      .populate('class', 'name section')
      .sort({ dueDate:1});
    res.json({success:true,count:fees.length,data:fees});
  } catch (err){
    res.status(500).json({success:false,message:err.message});
  }
};

exports.getFee = async (req,res)=>{
  try {                                         
    const fee = await Fee.findById(req.params.id)
      .populate('student class payments.collectedBy');
    if (!fee) return res.status(404).json({success: false,message:'Fee record not found.'});
    res.json({success:true,data:fee});
  } catch (err){
    res.status(500).json({success:false,message: err.message});
  }
};


exports.createFee = async (req,res)=>{
  try {
    const {
      student,
      class:className,
      session,
      feeType,
      totalAmount,
      paidAmount = 0,
      discountAmount = 0,
      fineAmount = 0,
      dueDate,
    } = req.body ?? {};
    if (
      typeof student !== 'string' || !student.trim() ||
      typeof className !== 'string' || !className.trim() ||
      typeof session !== 'string' || !session.trim() ||
      (feeType !== undefined && !validFeeType(feeType)) ||
      !dueDate || Number.isNaN(new Date(dueDate).getTime())
    ) {
      return res.status(400).json({ success: false, message: 'Invalid fee record details.' });
    }
    const amount = Number(totalAmount);
    const paid = Number(paidAmount);
    const discount = Number(discountAmount);
    const fine = Number(fineAmount);
    const balanceDue = amount - discount + fine;
    if (
      !Number.isFinite(amount) || amount <= 0 ||
      !Number.isFinite(paid) || paid < 0 ||
      !Number.isFinite(discount) || discount < 0 ||
      !Number.isFinite(fine) || fine < 0 ||
      paid > balanceDue
    ) {
      return res.status(400).json({ success: false, message: 'Invalid fee amounts.' });
    }
    let studentDoc;
    if (student.match(/^[0-9a-fA-F]{24}$/)){
      studentDoc = await Student.findById(student);
    } else {
      studentDoc = await Student.findOne({ name: new RegExp(`^${student}$`,'i')});
      if (!studentDoc){
        const allStudents = await Student.find({},'name _id');
        studentDoc = allStudents.find(s =>
          s.name.replace(/\s+/g,'').toLowerCase() === student.replace(/\s+/g,'').toLowerCase()
        );
      }
    }
    if (!studentDoc){
      const allStudents = await Student.find({},'name _id');
      const names = allStudents.map(s => s.name);
      return res.status(404).json({
        success: false,
        message: `Student not found. Available students: ${names.join(',')}`
      });
    }
    let classDoc;
    if (className.match(/^[0-9a-fA-F]{24}$/)){
      classDoc = await Class.findById(className);
    } else {
      classDoc = await Class.findOne({name:new RegExp(`^${className}$`,'i')});
      if (!classDoc){
        const allClasses = await Class.find({},'name _id');
        classDoc = allClasses.find(c =>
          c.name.replace(/\s+/g, '').toLowerCase() === className.replace(/\s+/g,'').toLowerCase()
        );
      }
    }
    if (!classDoc){
      const allClasses = await Class.find({},'name _id');
      const names = allClasses.map(c => c.name);
      return res.status(404).json({
        success: false,
        message: `Class not found. Available classes: ${names.join(',')}`
      });
    }
    const fee = await Fee.create({
      student:studentDoc._id,
      class:classDoc._id,
      session: session.trim(),
      feeType: feeType || 'tuition',
      totalAmount:amount,
      paidAmount:paid,
      discountAmount:discount,
      fineAmount:fine,
      dueDate,
      payments: paid > 0
        ? [{
            amount: paid,
            method: 'cash',
            receiptNo: generateReceiptNo(),
            remarks: 'Initial payment at fee creation',
            ...(req.user?._id ? { collectedBy: req.user._id } : {}),
          }]
        : [],
    });
    await fee.populate('student class');
    res.status(201).json({success:true,message:'Fee record created',data:fee});
  } catch (err){
    res.status(500).json({success:false,message:err.message});
  }
};
exports.recordPayment = async (req,res)=>{
  try {                                        
    const {method = 'cash',receiptNo,remarks} = req.body ?? {};
    const amount = Number(req.body?.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Payment amount must be greater than zero.' });
    }
    const paymentMethods = Fee.schema.path('payments').schema.path('method').enumValues;
    if (!paymentMethods.includes(method)) {
      return res.status(400).json({ success: false, message: 'Invalid payment method.' });
    }
    const fee = await Fee.findById(req.params.id)
      .populate('student', 'name guardian')
      .populate('class', 'name section');
    if (!fee) return res.status(404).json({success:false,message:'Fee record not found.'});
    if (amount > fee.balanceDue) {
      return res.status(400).json({
        success: false,
        message: `Payment exceeds the balance due of ₹${fee.balanceDue}.`,
      });
    }
    const payment = { amount, method, receiptNo: receiptNo || generateReceiptNo(), remarks };
    const collectorId = req.user?._id || req.user?.id;
    if (collectorId) payment.collectedBy = collectorId;
    fee.payments.push(payment);
    fee.paidAmount += amount;
    await fee.save();
    await Student.findByIdAndUpdate(fee.student._id,{feeStatus:fee.status});
    res.json({ success: true, message: `Payment of ₹${amount} recorded.`,data:fee});
  } catch (err){
    res.status(500).json({success:false,message:err.message});
  }
};
exports.getFeeStats = async (req, res) => {
  try {
    const stats = await Fee.aggregate([
      { $group:{
        _id: '$status',
        count:       { $sum:1},
        totalAmount: { $sum:'$totalAmount'},
        paidAmount:  { $sum:'$paidAmount'},
      }},
    ]);
    const totals = await Fee.aggregate([
      { $group: {
        _id:          null,
        totalRevenue: {$sum:'$totalAmount'},
        collected:    {$sum:'$paidAmount'},
      }},
    ]);
    res.json({ success: true, data: { breakdown: stats, totals: totals[0] } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
exports.sendFeeReminders = async (req,res)=>{
  try {
    const fees = await Fee.find({ status:{$in:['pending','overdue']}})
      .populate('student','name rollNumber guardian');
    let sent = 0, failed = 0;
    for (const fee of fees){
      const msg = `Dear Parent, fee of ₹${fee.balanceDue} is ${fee.status} for ${fee.student.name}. Due date: ${new Date(fee.dueDate).toLocaleDateString('en-IN')}. Please pay at the earliest.`;
      try {
        const result = await sendSMS(fee.student.guardian.phone,msg);
        await SmsLog.create({
          recipientType:  'parent',
          recipientPhone: fee.student.guardian.phone,
          recipientName:  fee.student.guardian.name,
          student:        fee.student._id,
          message:        msg,
          smsType:        'fee_reminder',
          status:         result.success ? 'sent' : 'failed',
          sentAt:         new Date(),
          sentBy:         req.user.id,
        });
        if (result.success) sent++; else failed++;
      } catch { failed++;}
    }
    res.json({ success: true, message: `Reminders sent: ${sent}, Failed: ${failed}`});
  } catch (err){
    res.status(500).json({ success: false,message:err.message});
  }
};

exports.updateFee = async (req, res) => {
  try {
    const fee = await Fee.findById(req.params.id);
    if (!fee) return res.status(404).json({ success: false, message: 'Fee record not found.' });
    const body = req.body ?? {};
    if (Object.prototype.hasOwnProperty.call(body, 'paidAmount')) {
      return res.status(400).json({
        success: false,
        message: 'Paid amount cannot be edited. Record a payment instead.',
      });
    }
    const {
      student,
      class:className,
      session,
      feeType,
      totalAmount,
      discountAmount = 0,
      fineAmount = 0,
      dueDate,
    } = body;
    const amount = Number(totalAmount);
    const discount = Number(discountAmount);
    const fine = Number(fineAmount);
    const balanceDue = amount - discount + fine;
    if (
      typeof student !== 'string' || !student.trim() ||
      typeof className !== 'string' || !className.trim() ||
      typeof session !== 'string' || !session.trim() ||
      !validFeeType(feeType) ||
      !Number.isFinite(amount) || amount <= 0 ||
      !Number.isFinite(discount) || discount < 0 ||
      !Number.isFinite(fine) || fine < 0 ||
      !dueDate || Number.isNaN(new Date(dueDate).getTime())
    ) {
      return res.status(400).json({ success: false, message: 'Invalid fee record details.' });
    }
    if (Number(fee.paidAmount) > balanceDue) {
      return res.status(400).json({
        success: false,
        message: 'The updated balance cannot be less than payments already recorded.',
      });
    }

    fee.set({
      student,
      class: className,
      session: session.trim(),
      feeType,
      totalAmount: amount,
      discountAmount: discount,
      fineAmount: fine,
      dueDate,
    });
    await fee.save();
    await fee.populate('student', 'name rollNumber guardian');
    await fee.populate('class', 'name section');
    res.json({ success: true, data: fee });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getPaymentHistory = async (req, res) => {
  try {
    const fees = await Fee.find({ 'payments.0': { $exists: true } })
      .populate('student', 'name rollNumber')
      .populate('class', 'name section')
      .sort({ updatedAt: -1 });
    const payments = fees.flatMap((fee) => fee.payments.map((payment) => ({
      ...payment.toObject(),
      feeId: fee._id,
      feeType: fee.feeType,
      session: fee.session,
      student: fee.student,
      class: fee.class,
    }))).sort((a, b) => new Date(b.paidOn).getTime() - new Date(a.paidOn).getTime());
    res.json({ success: true, count: payments.length, data: payments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


exports.deleteFee = async (req, res) => {
  try {
    const fee = await Fee.findById(req.params.id);
    if (!fee) return res.status(404).json({ success: false, message: 'Fee record not found.' });
    const payments = Array.isArray(fee.payments) ? fee.payments : [];
    if (fee.paidAmount > 0 || payments.length > 0){
      const recordedAmount = fee.paidAmount || payments.reduce((sum, payment) => sum + Number(payment.amount || 0),0);
      return res.status(400).json({
        success: false,
        message: `Cannot delete fee record with recorded payments of ₹${recordedAmount}. Payment history must be retained.`
      });
    }
    await Fee.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Fee record deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};