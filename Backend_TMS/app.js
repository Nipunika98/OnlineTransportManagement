const express = require('express');
const connectDB = require('./config/db');
require('dotenv').config();
const cors = require('cors');
const bodyParser = require('body-parser');

// Routes Imports
const authRoute = require('./routes/auth');
const dashboardRoute = require('./routes/dashboard');
const employeeRoute = require('./routes/employee');
const projectRoute = require('./routes/project');
const taskRoute = require('./routes/task');
const timesheetRoute = require('./routes/timesheet');
const attendanceRoute = require('./routes/attendance');
const vehicleRoute = require('./routes/vehicle');
const dailyReportRoutes = require('./routes/dailyReport');
const expenseRoutes = require('./routes/expenses');
// Add these new route imports
// const otherExpenseRoutes = require('./routes/otherExpenses');
// const logSheetRoutes = require('./routes/logSheets');

const app = express();
const PORT = process.env.PORT || 8081; // Fallback to 8081 if not in .env
connectDB();

// Enhanced CORS configuration
const allowedOrigins = [
  'http://localhost:3000',        // Local development
  // 'http://209.38.88.166',         // Your DigitalOcean IP
  // 'http://www.dilshantransports.lk'         // Replace with your actual domain
];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(bodyParser.json());

// API's
app.use('/api', authRoute);
app.use('/api', dashboardRoute);
app.use('/api', employeeRoute);
app.use('/api', projectRoute);
app.use('/api', taskRoute);
app.use('/api', timesheetRoute);
app.use('/api', attendanceRoute);
app.use('/api', vehicleRoute);
app.use('/api', dailyReportRoutes);
app.use('/api', expenseRoutes);
// Add these new route uses
// app.use('/api', otherExpenseRoutes);
// app.use('/api', logSheetRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy' });
});

// Server Listen - Bind to 0.0.0.0 for external access
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on http://0.0.0.0:${PORT}`);
});
