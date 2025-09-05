const mongoose = require('mongoose');

const dailyReportSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  vehicleNumber: { type: String, required: true },
  upwayAmount: { type: Number },
  downwayAmount: { type: Number },
  expenses: { type: Number },
  dailyBalance: { type: Number },
  monthlyBalance: { type: Number },
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  conductorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  driverName: { type: String },
  conductorName: { type: String },
  specialNotes: { type: String },
  fuelAmount: { type: Number },
  driverSalary: { type: Number },
  conductorSalary: { type: Number },
  food: { type: Number },
  logsheets: [{
    details: { type: String, required: true },
    amount: { type: Number, required: true },
    date: { type: Date, default: Date.now },
    vehicleNumber: { type: String}
  }],
  otherExpenses: [{
    description: { type: String, required: true },
    amount: { type: Number, required: true },
    date: { type: Date, default: Date.now },
    note: { type: String },
    vehicleNumber: { type: String }
  }]
}, {
  timestamps: true,
});

module.exports = mongoose.model('DailyReport', dailyReportSchema);
