const express = require('express');
const router = express.Router();
const Expense = require('../models/Expense');
const Vehicle = require('../models/vehicle');

// POST: Add new expense
router.post('/expenses', async (req, res) => {
    try {
        const {
            date,
            serviceType,
            description,
            amount,
            vehicle,
            nextServiceKm,
            lastServiceDate,
            serviceRecords
        } = req.body;

        // Validate vehicle exists by vehicle number
        const vehicleExists = await Vehicle.findOne({ vehicleNumber: vehicle });
        if (!vehicleExists) {
            return res.status(400).json({
                success: false,
                message: 'Vehicle not found',
                error: `Vehicle with number ${vehicle} does not exist`
            });
        }


        // Create new expense
        const newExpense = new Expense({
            date,
            serviceType,
            description,
            amount,
            vehicle,
            nextServiceKm,
            lastServiceDate,
            serviceRecords
        });

        await newExpense.save();
        res.status(201).json({
            message: 'Expense added successfully',
            expense: newExpense
        });
    } catch (error) {
        console.error('Error adding expense:', error);
        res.status(500).json({ message: 'Server error' });
    }
});


// GET expenses with vehicle details
router.get('/expenses', async (req, res) => {
    try {
        const { month, year, vehicle } = req.query;

        let filter = {};

        // Date filtering
        if (month && year) {
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0);
            filter.date = { $gte: startDate, $lte: endDate };
        }

        // Vehicle filtering (using vehicle number string)
        if (vehicle && vehicle !== 'all') {
            filter.vehicle = vehicle;
        }

        // Get expenses without trying to populate
        const expenses = await Expense.find(filter).sort({ date: -1 });

        // Get vehicle details separately
        const vehicleNumbers = [...new Set(expenses.map(e => e.vehicle))];
        const vehicles = await Vehicle.find(
            { vehicleNumber: { $in: vehicleNumbers } },
            'vehicleNumber vehicleName'
        );

        // Create mapping of vehicle numbers to names
        const vehicleMap = {};
        vehicles.forEach(v => {
            vehicleMap[v.vehicleNumber] = v.vehicleName;
        });

        // Enhance expenses with vehicle names
        const enhancedExpenses = expenses.map(expense => ({
            ...expense.toObject(),
            vehicleName: vehicleMap[expense.vehicle] || 'Unknown Vehicle'
        }));

        res.status(200).json({
            success: true,
            data: enhancedExpenses
        });

    } catch (error) {
        console.error('Error fetching expenses:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching expenses',
            error: error.message
        });
    }
});
// GET: Get expense by ID
router.get('/expenses/:id', async (req, res) => {
    try {
        const expense = await Expense.findById(req.params.id)
            .populate('vehicle', 'vehicleNumber vehicleName');

        if (!expense) {
            return res.status(404).json({ message: 'Expense not found' });
        }

        res.status(200).json(expense);
    } catch (error) {
        console.error('Error fetching expense:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// PUT: Update expense by ID
router.put('/expenses/:id', async (req, res) => {
    try {
        const {
            date,
            serviceType,
            description,
            amount,
            vehicle,
            nextServiceKm,
            lastServiceDate,
            serviceRecords
        } = req.body;

        // Validate vehicle exists
        if (vehicle) {
            const vehicleExists = await Vehicle.findOne({ vehicleNumber: vehicle });
            if (!vehicleExists) {
                return res.status(400).json({ message: 'Vehicle not found' });
            }
        }

        const updatedExpense = await Expense.findByIdAndUpdate(
            req.params.id,
            {
                date,
                serviceType,
                description,
                amount,
                vehicle,
                nextServiceKm,
                lastServiceDate,
                serviceRecords
            },
            { new: true, runValidators: true }
        );

        if (!updatedExpense) {
            return res.status(404).json({ message: 'Expense not found' });
        }

        res.status(200).json({
            message: 'Expense updated successfully',
            expense: updatedExpense
        });
    } catch (error) {
        console.error('Error updating expense:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// DELETE: Delete expense by ID
router.delete('/expenses/:id', async (req, res) => {
    try {
        const deletedExpense = await Expense.findByIdAndDelete(req.params.id);

        if (!deletedExpense) {
            return res.status(404).json({ message: 'Expense not found' });
        }

        res.status(200).json({ message: 'Expense deleted successfully' });
    } catch (error) {
        console.error('Error deleting expense:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// POST: Mark expenses as deducted (month-end closing)
router.post('/expenses/monthly-deduction', async (req, res) => {
    try {
        const { month, year } = req.body;

        if (!month || !year) {
            return res.status(400).json({ message: 'Month and year are required' });
        }

        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0);

        // Update all expenses in the month that haven't been deducted yet
        const result = await Expense.updateMany(
            {
                date: { $gte: startDate, $lte: endDate },
                isMonthlyDeducted: false
            },
            { $set: { isMonthlyDeducted: true } }
        );

        res.status(200).json({
            message: `Marked ${result.modifiedCount} expenses as deducted`,
            modifiedCount: result.modifiedCount
        });
    } catch (error) {
        console.error('Error processing monthly deduction:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET: Calculate monthly budget from daily reports
router.get('/expenses/monthly-budget', async (req, res) => {
    try {
        const { month, year } = req.query;

        if (!month || !year) {
            return res.status(400).json({ message: 'Month and year are required' });
        }

        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0);

        // Fetch daily reports for the month
        const dailyReports = await DailyReport.find({
            date: { $gte: startDate, $lte: endDate }
        });

        // Calculate income (upway + downway)
        const totalIncome = dailyReports.reduce((sum, report) => {
            return sum + (report.upwayAmount || 0) + (report.downwayAmount || 0);
        }, 0);

        // Calculate expenses
        const totalExpenses = dailyReports.reduce((sum, report) => {
            return sum + (report.expenses || 0);
        }, 0);

        // Calculate budget
        const monthlyBudget = totalIncome - totalExpenses;

        res.status(200).json({
            month,
            year,
            totalIncome,
            totalExpenses,
            monthlyBudget
        });
    } catch (error) {
        console.error('Error calculating monthly budget:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
