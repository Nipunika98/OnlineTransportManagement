const express = require('express');
const router = express.Router();
const Employee = require('../models/employees');

// POST: Add new employee
router.post('/employee', async (req, res) => {
  try {
    const { employee_id, firstName, lastName, nickname, phone, nic, workType, startDate, email } = req.body;

    const existingEmployee = await Employee.findOne({
      $or: [{ employee_id }, { nic }, { email }]
    });
    if (existingEmployee) {
      return res.status(400).json({ message: 'Employee ID, NIC or Email already exists' });
    }

    const newEmployee = new Employee({
      employee_id,
      firstName,
      lastName,
      nickname: nickname || '', // Ensure nickname is included
      phone,
      nic,
      workType,
      startDate,
      email
    });

    await newEmployee.save();
    res.status(201).json({ message: 'Employee added successfully', employee: newEmployee });
  } catch (error) {
    console.error('Error adding employee:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET: List all employees
router.get('/employees', async (req, res) => {
  try {
    const employees = await Employee.find().sort({ createdAt: -1 });
    res.status(200).json(employees);
  } catch (error) {
    console.error('Error fetching employees:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT: Update employee by id
router.put('/employee/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { employee_id, firstName, lastName, nickname, phone, nic, workType, startDate, email } = req.body;

    // Check if employee_id, nic, or email is being updated to an existing one
    const employeeWithSameIdOrNic = await Employee.findOne({
      $or: [{ employee_id }, { nic }, { email }],
      _id: { $ne: id }
    });

    if (employeeWithSameIdOrNic) {
      let message = 'Another employee with ';
      if (employeeWithSameIdOrNic.employee_id === employee_id) message += 'this ID ';
      if (employeeWithSameIdOrNic.nic === nic) message += message.endsWith('ID ') ? 'or NIC ' : 'this NIC ';
      if (employeeWithSameIdOrNic.email === email) message += message.endsWith('NIC ') ? 'or Email ' : 'this Email ';
      message += 'already exists';

      return res.status(400).json({ message });
    }

    const updatedEmployee = await Employee.findByIdAndUpdate(
        id,
        {
          employee_id,
          firstName,
          lastName,
          nickname: nickname || '', // Ensure nickname is included
          phone,
          nic,
          workType,
          startDate,
          email
        },
        { new: true, runValidators: true }
    );

    if (!updatedEmployee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.status(200).json({ message: 'Employee updated successfully', employee: updatedEmployee });
  } catch (error) {
    console.error('Error updating employee:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE: Delete employee by id
router.delete('/employee/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const deletedEmployee = await Employee.findByIdAndDelete(id);

    if (!deletedEmployee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.status(200).json({ message: 'Employee deleted successfully' });
  } catch (error) {
    console.error('Error deleting employee:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
