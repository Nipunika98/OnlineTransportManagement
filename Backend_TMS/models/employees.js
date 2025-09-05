const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  employee_id: { type: String, required: true, unique: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  nickname: { type: String, default: '' },
  phone: { type: String, required: true },
  nic: { type: String, required: true, unique: true },
  workType: { type: String, required: true },
  startDate: { type: Date, required: true },
  email: { type: String, required: true, unique: true },
});

module.exports = mongoose.model('Employee', employeeSchema);
