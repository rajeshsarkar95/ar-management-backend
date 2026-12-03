
require('express-async-errors');
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const connectDB = require('./config/db');

const errorHandler = require('./middleware/errorHandler');
const { notFound } = require('./middleware/notFound');
const authRoutes = require('./routes/authRoutes');
const studentRoutes = require('./routes/studentRoutes');
const teacherRoutes = require('./routes/teacherRoutes');
const staffRoutes = require('./routes/staffRoutes');
const departmentRoutes = require('./routes/departmentRoutes');
const employeeRecordRoutes = require('./routes/employeeRecordRoutes');
const classRoutes = require('./routes/classRoutes');
const subjectRoutes = require('./routes/subjectRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const examRoutes = require('./routes/examRoutes');
const resultRoutes = require('./routes/resultRoutes');
const feeRoutes = require('./routes/feeRoutes');
const feeSetupRoutes = require('./routes/feeSetupRoutes');
const financeRoutes = require('./routes/financeRoutes');
const noticeRoutes = require('./routes/noticeRoutes');
const smsRoutes = require('./routes/smsRoutes');
const timetableRoutes = require('./routes/timetableRoutes');
const libraryRoutes = require('./routes/libraryRoutes');
const transportRoutes = require('./routes/transportRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const admissionRoutes = require('./routes/admissionRoutes');
const admissionErrorHandler = require('./middleware/admissionErrorHandler');
const reportHubRoutes = require('./routes/reportHubRoutes');

const app = express();

// Security middleware
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: 'cross-origin',
    },
  })
);

// CORS configuration
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'https://edu-manage-eta.vercel.app',
];

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests without an Origin header (Postman, server-to-server)
      if (!origin) {
        return callback(null, true);
      }
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('CORS blocked: ' + origin));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// Logging
app.use(
  morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev')
);
// Body parsers
app.use(express.json({limit:'10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
// Static uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'School Management API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// API routes
const API = '/api/v1';

app.use(`${API}/auth`, authRoutes);
app.use(`${API}/dashboard`, dashboardRoutes);
app.use(`${API}/students`, studentRoutes);
app.use(`${API}/teachers`, teacherRoutes);
app.use(`${API}/staff`, staffRoutes);
app.use(`${API}/departments`, departmentRoutes);
app.use(`${API}/employee-records`, employeeRecordRoutes);
app.use(`${API}/classes`, classRoutes);
app.use(`${API}/subjects`, subjectRoutes);
app.use(`${API}/attendance`, attendanceRoutes);
app.use(`${API}/exams`, examRoutes);
app.use(`${API}/results`, resultRoutes);
app.use(`${API}/fees`, feeRoutes);
app.use(`${API}/fee-management`, feeSetupRoutes);
app.use(`${API}/finance`, financeRoutes);
app.use(`${API}/notices`, noticeRoutes);
app.use(`${API}/sms`, smsRoutes);
app.use(`${API}/timetable`, timetableRoutes);
app.use(`${API}/library`, libraryRoutes);
app.use(`${API}/transport`, transportRoutes);
app.use(`${API}/admissions`, admissionRoutes, admissionErrorHandler);
app.use(`${API}`, reportHubRoutes);

// 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

// Server startup
const PORT = process.env.PORT || 5000;

const startServer = async () =>{
  try {
    await connectDB();
    console.log(' MongoDB Connected Successfully');
    app.listen(PORT, () => {
      console.log('\ Server running on port ' + PORT);
      console.log(' API Base: http://localhost:' + PORT + '/api/v1');
      console.log(' Environment: ' + process.env.NODE_ENV + '\n');
    });
  } catch (error) {
    console.error('\n Server startup failed!');
    console.error('MongoDB Error:', error.message);
    process.exit(1);
  }
};

startServer();

module.exports = app;
