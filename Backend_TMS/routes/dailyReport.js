const express = require('express');
const router = express.Router();
const DailyReport = require('../models/dailyReport');

// POST: Add new daily report
router.post('/daily-report', async (req, res) => {
  try {
    const {
      date,
      vehicleNumber,
      upwayAmount,
      downwayAmount,
      driverId,
      conductorId,
      specialNotes,
      fuelAmount,
      driverSalary,
      conductorSalary,
      food,
      otherExpenses,
      driverName,
      conductorName,
      logsheets,
    } = req.body;

    // Auto-populate vehicleNumber for embedded documents
    const processedLogsheets = logsheets ? logsheets.map(logsheet => ({
      ...logsheet,
      vehicleNumber: logsheet.vehicleNumber || vehicleNumber
    })) : [];

    const processedOtherExpenses = otherExpenses ? otherExpenses.map(expense => ({
      ...expense,
      vehicleNumber: expense.vehicleNumber || vehicleNumber
    })) : [];

    // Calculate totals
    const expenses = calculateTotalExpenses({
      fuelAmount,
      driverSalary,
      conductorSalary,
      food,
    });

    const monthlyExpenses = calculateTotalMonthlyExpenses({
      logsheets: processedLogsheets,
      otherExpenses: processedOtherExpenses
    });

    const dailyBalance = (parseFloat(upwayAmount) + parseFloat(downwayAmount)) - expenses;
    const monthlyBalance = (parseFloat(dailyBalance)) - monthlyExpenses;

    const newReport = new DailyReport({
      date,
      vehicleNumber,
      upwayAmount,
      downwayAmount,
      expenses,
      dailyBalance,
      monthlyBalance,
      driverId,
      conductorId,
      driverName,
      conductorName,
      specialNotes,
      fuelAmount,
      driverSalary,
      conductorSalary,
      food,
      otherExpenses: processedOtherExpenses,
      logsheets: processedLogsheets
    });

    await newReport.save();
    res.status(201).json({ message: 'Daily report added successfully', report: newReport });
  } catch (error) {
    console.error('Error adding daily report:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET: List all daily reports with populated driver/conductor info
router.get('/daily-reports', async (req, res) => {
  try {
    const reports = await DailyReport.find()
        .populate('driverId', 'firstName lastName')
        .populate('conductorId', 'firstName lastName')
        .sort({ date: -1 });
    res.status(200).json(reports);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET: Single daily report by ID
router.get('/daily-report/:id', async (req, res) => {
  try {
    const report = await DailyReport.findById(req.params.id)
        .populate('driverId', 'firstName lastName')
        .populate('conductorId', 'firstName lastName');

    if (!report) {
      return res.status(404).json({ message: 'Daily report not found' });
    }
    res.status(200).json(report);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
// PUT: Update daily report by id
router.put('/daily-report/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      date,
      vehicleNumber,
      upwayAmount,
      downwayAmount,
      driverId,
      conductorId,
      specialNotes,
      fuelAmount,
      driverSalary,
      conductorSalary,
      food,
      otherExpenses,
      driverName,
      conductorName,
      logsheets,
    } = req.body;

    // Auto-populate vehicleNumber for embedded documents
    const processedLogsheets = logsheets ? logsheets.map(logsheet => ({
      ...logsheet,
      vehicleNumber: logsheet.vehicleNumber || vehicleNumber
    })) : [];

    const processedOtherExpenses = otherExpenses ? otherExpenses.map(expense => ({
      ...expense,
      vehicleNumber: expense.vehicleNumber || vehicleNumber
    })) : [];

    // Calculate totals
    const expenses = calculateTotalExpenses({
      fuelAmount,
      driverSalary,
      conductorSalary,
      food,
    });

    const monthlyExpenses = calculateTotalMonthlyExpenses({
      logsheets: processedLogsheets,
      otherExpenses: processedOtherExpenses
    });

    const dailyBalance = (parseFloat(upwayAmount) + parseFloat(downwayAmount)) - expenses;
    const monthlyBalance = (parseFloat(dailyBalance)) - monthlyExpenses;

    const updatedReport = await DailyReport.findByIdAndUpdate(
        id,
        {
          date,
          vehicleNumber,
          upwayAmount,
          downwayAmount,
          expenses,
          dailyBalance,
          monthlyBalance,
          driverId,
          conductorId,
          driverName,
          conductorName,
          specialNotes,
          fuelAmount,
          driverSalary,
          conductorSalary,
          food,
          otherExpenses: processedOtherExpenses,
          logsheets: processedLogsheets
        },
        { new: true, runValidators: true }
    );

    if (!updatedReport) {
      return res.status(404).json({ message: 'Daily report not found' });
    }

    res.status(200).json({ message: 'Daily report updated successfully', report: updatedReport });
  } catch (error) {
    console.error('Error updating daily report:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});


// DELETE: Delete daily report by id
router.delete('/daily-report/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedReport = await DailyReport.findByIdAndDelete(id);

    if (!deletedReport) {
      return res.status(404).json({ message: 'Daily report not found' });
    }

    res.status(200).json({ message: 'Daily report deleted successfully' });
  } catch (error) {
    console.error('Error deleting daily report:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get vehicle balances
router.get('/daily-reports/vehicle-balances', async (req, res) => {
  try {
    const vehicleBalances = await DailyReport.aggregate([
      {
        $group: {
          _id: "$vehicleNumber",
          totalBalance: { $sum: "$dailyBalance" }
        }
      },
      {
        $project: {
          _id: 0,
          vehicleNumber: "$_id",
          totalBalance: 1
        }
      },
      {
        $sort: { vehicleNumber: 1 }
      }
    ]);

    res.status(200).json(vehicleBalances);
  } catch (error) {
    console.error('Error fetching vehicle balances:', error);
    res.status(500).json({
      message: 'Error fetching vehicle balances',
      error: error.message
    });
  }
});

// Other Expenses Routes - Now embedded in daily reports
// GET: Get all other expenses (aggregated from all daily reports)
router.get('/other-expenses', async (req, res) => {
  try {
    const { month, year, vehicle } = req.query;

    let matchQuery = {};

    if (month && year) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      matchQuery.date = { $gte: startDate, $lte: endDate };
    }

    if (vehicle && vehicle !== 'all') {
      matchQuery.vehicleNumber = vehicle;
    }

    const reports = await DailyReport.find(matchQuery).sort({ date: -1 });

    // Extract and flatten other expenses from all reports
    const allExpenses = [];
    reports.forEach(report => {
      if (report.otherExpenses && report.otherExpenses.length > 0) {
        report.otherExpenses.forEach(expense => {
          allExpenses.push({
            ...expense.toObject(),
            date: report.date,
            vehicleNumber: report.vehicleNumber,
            reportId: report._id // Include report ID for reference
          });
        });
      }
    });

    res.status(200).json(allExpenses);
  } catch (error) {
    console.error('Error fetching other expenses:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST: Add new other expense to a specific daily report
router.post('/other-expenses', async (req, res) => {
  try {
    const { description, amount, date, note, vehicleNumber } = req.body;

    // Find or create a daily report for this date and vehicle
    let report = await DailyReport.findOne({
      date: date,
      vehicleNumber: vehicleNumber
    });

    if (!report) {
      // Create a new daily report if one doesn't exist
      report = new DailyReport({
        date,
        vehicleNumber,
        upwayAmount: 0,
        downwayAmount: 0,
        expenses: 0,
        dailyBalance: 0,
        monthlyBalance: 0,
        otherExpenses: [],
        logsheets: []
      });
    }

    // Add the new expense
    const newExpense = {
      description,
      amount: parseFloat(amount),
      date,
      note,
      vehicleNumber
    };

    report.otherExpenses.push(newExpense);

    // Recalculate totals
    const expenses = calculateTotalExpenses({
      fuelAmount: report.fuelAmount || 0,
      driverSalary: report.driverSalary || 0,
      conductorSalary: report.conductorSalary || 0,
      food: report.food || 0,
    });

    const monthlyExpenses = calculateTotalMonthlyExpenses({
      logsheets: report.logsheets || [],
      otherExpenses: report.otherExpenses || []
    });

    report.expenses = expenses;
    report.dailyBalance = (parseFloat(report.upwayAmount || 0) + parseFloat(report.downwayAmount || 0)) - expenses;
    report.monthlyBalance = (parseFloat(report.dailyBalance)) - monthlyExpenses;

    await report.save();

    res.status(201).json({ message: 'Other expense added successfully', expense: newExpense });
  } catch (error) {
    console.error('Error adding other expense:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT: Update other expense by id (embedded in daily report)
router.put('/other-expenses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { description, amount, date, note, vehicleNumber } = req.body;

    // Find the daily report containing this expense
    const report = await DailyReport.findOne({
      date: date,
      vehicleNumber: vehicleNumber
    });

    if (!report) {
      return res.status(404).json({ message: 'Daily report not found for this date and vehicle' });
    }

    // Find and update the expense
    const expenseIndex = report.otherExpenses.findIndex(exp =>
        exp._id && exp._id.toString() === id
    );

    if (expenseIndex === -1) {
      return res.status(404).json({ message: 'Other expense not found' });
    }

    report.otherExpenses[expenseIndex] = {
      description,
      amount: parseFloat(amount),
      date,
      note,
      vehicleNumber,
      _id: id // Preserve the ID
    };

    // Recalculate totals
    const expenses = calculateTotalExpenses({
      fuelAmount: report.fuelAmount || 0,
      driverSalary: report.driverSalary || 0,
      conductorSalary: report.conductorSalary || 0,
      food: report.food || 0,
    });

    const monthlyExpenses = calculateTotalMonthlyExpenses({
      logsheets: report.logsheets || [],
      otherExpenses: report.otherExpenses || []
    });

    report.expenses = expenses;
    report.dailyBalance = (parseFloat(report.upwayAmount || 0) + parseFloat(report.downwayAmount || 0)) - expenses;
    report.monthlyBalance = (parseFloat(report.dailyBalance)) - monthlyExpenses;

    await report.save();

    res.status(200).json({ message: 'Other expense updated successfully', expense: report.otherExpenses[expenseIndex] });
  } catch (error) {
    console.error('Error updating other expense:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// DELETE: Delete other expense by id (embedded in daily report)
router.delete('/other-expenses/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Search through all reports to find the one containing this expense
    const reports = await DailyReport.find({
      'otherExpenses._id': id
    });

    if (reports.length === 0) {
      return res.status(404).json({ message: 'Other expense not found in any report' });
    }

    // Assuming the expense only exists in one report
    const report = reports[0];

    // Remove the expense
    const initialLength = report.otherExpenses.length;
    report.otherExpenses = report.otherExpenses.filter(exp =>
        !exp._id || exp._id.toString() !== id
    );

    if (report.otherExpenses.length === initialLength) {
      return res.status(404).json({ message: 'Other expense not found' });
    }

    // Recalculate totals
    const expenses = calculateTotalExpenses({
      fuelAmount: report.fuelAmount || 0,
      driverSalary: report.driverSalary || 0,
      conductorSalary: report.conductorSalary || 0,
      food: report.food || 0,
    });

    const monthlyExpenses = calculateTotalMonthlyExpenses({
      logsheets: report.logsheets || [],
      otherExpenses: report.otherExpenses || []
    });

    report.expenses = expenses;
    report.dailyBalance = (parseFloat(report.upwayAmount || 0) + parseFloat(report.downwayAmount || 0)) - expenses;
    report.monthlyBalance = (parseFloat(report.dailyBalance)) - monthlyExpenses;

    await report.save();

    res.status(200).json({ message: 'Other expense deleted successfully' });
  } catch (error) {
    console.error('Error deleting other expense:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
//
// // DELETE: Delete other expense by id (embedded in daily report)
// router.delete('/other-expenses/:id', async (req, res) => {
//   try {
//     const { id } = req.params;
//
//     // We need to find which report contains this expense
//     // This is a bit tricky since we don't know the date/vehicle
//     // You might want to pass these as query parameters
//
//     const { date, vehicleNumber } = req.query;
//
//     if (!date || !vehicleNumber) {
//       return res.status(400).json({ message: 'Date and vehicleNumber query parameters are required' });
//     }
//
//     // Find the daily report
//     const report = await DailyReport.findOne({
//       date: date,
//       vehicleNumber: vehicleNumber
//     });
//
//     if (!report) {
//       return res.status(404).json({ message: 'Daily report not found' });
//     }
//
//     // Remove the expense
//     const initialLength = report.otherExpenses.length;
//     report.otherExpenses = report.otherExpenses.filter(exp =>
//         !exp._id || exp._id.toString() !== id
//     );
//
//     if (report.otherExpenses.length === initialLength) {
//       return res.status(404).json({ message: 'Other expense not found' });
//     }
//
//     // Recalculate totals
//     const expenses = calculateTotalExpenses({
//       fuelAmount: report.fuelAmount || 0,
//       driverSalary: report.driverSalary || 0,
//       conductorSalary: report.conductorSalary || 0,
//       food: report.food || 0,
//     });
//
//     const monthlyExpenses = calculateTotalMonthlyExpenses({
//       logsheets: report.logsheets || [],
//       otherExpenses: report.otherExpenses || []
//     });
//
//     report.expenses = expenses;
//     report.dailyBalance = (parseFloat(report.upwayAmount || 0) + parseFloat(report.downwayAmount || 0)) - expenses;
//     report.monthlyBalance = (parseFloat(report.dailyBalance)) - monthlyExpenses;
//
//     await report.save();
//
//     res.status(200).json({ message: 'Other expense deleted successfully' });
//   } catch (error) {
//     console.error('Error deleting other expense:', error);
//     res.status(500).json({ message: 'Server error', error: error.message });
//   }
// });

// Log Sheets Routes - Now embedded in daily reports
// GET: Get all log sheets (aggregated from all daily reports)
router.get('/logsheets', async (req, res) => {
  try {
    const { month, year, vehicle } = req.query;

    let matchQuery = {};

    if (month && year) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0);
      matchQuery.date = { $gte: startDate, $lte: endDate };
    }

    if (vehicle && vehicle !== 'all') {
      matchQuery.vehicleNumber = vehicle;
    }

    const reports = await DailyReport.find(matchQuery).sort({ date: -1 });

    // Extract and flatten log sheets from all reports
    const allLogSheets = [];
    reports.forEach(report => {
      if (report.logsheets && report.logsheets.length > 0) {
        report.logsheets.forEach(logsheet => {
          allLogSheets.push({
            ...logsheet.toObject(),
            date: report.date,
            vehicleNumber: report.vehicleNumber,
            reportId: report._id // Include report ID for reference
          });
        });
      }
    });

    res.status(200).json(allLogSheets);
  } catch (error) {
    console.error('Error fetching log sheets:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST: Add new log sheet to a specific daily report
router.post('/logsheets', async (req, res) => {
  try {
    const { details, amount, date, vehicleNumber } = req.body;

    // Find or create a daily report for this date and vehicle
    let report = await DailyReport.findOne({
      date: date,
      vehicleNumber: vehicleNumber
    });

    if (!report) {
      // Create a new daily report if one doesn't exist
      report = new DailyReport({
        date,
        vehicleNumber,
        upwayAmount: 0,
        downwayAmount: 0,
        expenses: 0,
        dailyBalance: 0,
        monthlyBalance: 0,
        otherExpenses: [],
        logsheets: []
      });
    }

    // Add the new log sheet
    const newLogSheet = {
      details,
      amount: parseFloat(amount),
      date,
      vehicleNumber
    };

    report.logsheets.push(newLogSheet);

    // Recalculate totals
    const expenses = calculateTotalExpenses({
      fuelAmount: report.fuelAmount || 0,
      driverSalary: report.driverSalary || 0,
      conductorSalary: report.conductorSalary || 0,
      food: report.food || 0,
    });

    const monthlyExpenses = calculateTotalMonthlyExpenses({
      logsheets: report.logsheets || [],
      otherExpenses: report.otherExpenses || []
    });

    report.expenses = expenses;
    report.dailyBalance = (parseFloat(report.upwayAmount || 0) + parseFloat(report.downwayAmount || 0)) - expenses;
    report.monthlyBalance = (parseFloat(report.dailyBalance)) - monthlyExpenses;

    await report.save();

    res.status(201).json({ message: 'Log sheet added successfully', logSheet: newLogSheet });
  } catch (error) {
    console.error('Error adding log sheet:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT: Update log sheet by id (embedded in daily report)
router.put('/logsheets/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { details, amount, date, vehicleNumber } = req.body;

    // Find the daily report containing this log sheet
    const report = await DailyReport.findOne({
      date: date,
      vehicleNumber: vehicleNumber
    });

    if (!report) {
      return res.status(404).json({ message: 'Daily report not found for this date and vehicle' });
    }

    // Find and update the log sheet
    const logsheetIndex = report.logsheets.findIndex(log =>
        log._id && log._id.toString() === id
    );

    if (logsheetIndex === -1) {
      return res.status(404).json({ message: 'Log sheet not found' });
    }

    report.logsheets[logsheetIndex] = {
      details,
      amount: parseFloat(amount),
      date,
      vehicleNumber,
      _id: id // Preserve the ID
    };

    // Recalculate totals
    const expenses = calculateTotalExpenses({
      fuelAmount: report.fuelAmount || 0,
      driverSalary: report.driverSalary || 0,
      conductorSalary: report.conductorSalary || 0,
      food: report.food || 0,
    });

    const monthlyExpenses = calculateTotalMonthlyExpenses({
      logsheets: report.logsheets || [],
      otherExpenses: report.otherExpenses || []
    });

    report.expenses = expenses;
    report.dailyBalance = (parseFloat(report.upwayAmount || 0) + parseFloat(report.downwayAmount || 0)) - expenses;
    report.monthlyBalance = (parseFloat(report.dailyBalance)) - monthlyExpenses;

    await report.save();

    res.status(200).json({ message: 'Log sheet updated successfully', logSheet: report.logsheets[logsheetIndex] });
  } catch (error) {
    console.error('Error updating log sheet:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// DELETE: Delete log sheet by id (embedded in daily report)
router.delete('/logsheets/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Search through all reports to find the one containing this log sheet
    const reports = await DailyReport.find({
      'logsheets._id': id
    });

    if (reports.length === 0) {
      return res.status(404).json({ message: 'Log sheet not found in any report' });
    }

    // Assuming the log sheet only exists in one report
    const report = reports[0];

    // Remove the log sheet
    const initialLength = report.logsheets.length;
    report.logsheets = report.logsheets.filter(log =>
        !log._id || log._id.toString() !== id
    );

    if (report.logsheets.length === initialLength) {
      return res.status(404).json({ message: 'Log sheet not found' });
    }

    // Recalculate totals
    const expenses = calculateTotalExpenses({
      fuelAmount: report.fuelAmount || 0,
      driverSalary: report.driverSalary || 0,
      conductorSalary: report.conductorSalary || 0,
      food: report.food || 0,
    });

    const monthlyExpenses = calculateTotalMonthlyExpenses({
      logsheets: report.logsheets || [],
      otherExpenses: report.otherExpenses || []
    });

    report.expenses = expenses;
    report.dailyBalance = (parseFloat(report.upwayAmount || 0) + parseFloat(report.downwayAmount || 0)) - expenses;
    report.monthlyBalance = (parseFloat(report.dailyBalance)) - monthlyExpenses;

    await report.save();

    res.status(200).json({ message: 'Log sheet deleted successfully' });
  } catch (error) {
    console.error('Error deleting log sheet:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
// DELETE: Delete log sheet by id (embedded in daily report)
// router.delete('/logsheets/:id', async (req, res) => {
//   try {
//     const { id } = req.params;
//
//     // We need to find which report contains this log sheet
//     const { date, vehicleNumber } = req.query;
//
//     if (!date || !vehicleNumber) {
//       return res.status(400).json({ message: 'Date and vehicleNumber query parameters are required' });
//     }
//
//     // Find the daily report
//     const report = await DailyReport.findOne({
//       date: date,
//       vehicleNumber: vehicleNumber
//     });
//
//     if (!report) {
//       return res.status(404).json({ message: 'Daily report not found' });
//     }
//
//     // Remove the log sheet
//     const initialLength = report.logsheets.length;
//     report.logsheets = report.logsheets.filter(log =>
//         !log._id || log._id.toString() !== id
//     );
//
//     if (report.logsheets.length === initialLength) {
//       return res.status(404).json({ message: 'Log sheet not found' });
//     }
//
//     // Recalculate totals
//     const expenses = calculateTotalExpenses({
//       fuelAmount: report.fuelAmount || 0,
//       driverSalary: report.driverSalary || 0,
//       conductorSalary: report.conductorSalary || 0,
//       food: report.food || 0,
//     });
//
//     const monthlyExpenses = calculateTotalMonthlyExpenses({
//       logsheets: report.logsheets || [],
//       otherExpenses: report.otherExpenses || []
//     });
//
//     report.expenses = expenses;
//     report.dailyBalance = (parseFloat(report.upwayAmount || 0) + parseFloat(report.downwayAmount || 0)) - expenses;
//     report.monthlyBalance = (parseFloat(report.dailyBalance)) - monthlyExpenses;
//
//     await report.save();
//
//     res.status(200).json({ message: 'Log sheet deleted successfully' });
//   } catch (error) {
//     console.error('Error deleting log sheet:', error);
//     res.status(500).json({ message: 'Server error', error: error.message });
//   }
// });

// Helper functions
function calculateTotalExpenses({
                                  fuelAmount = 0,
                                  driverSalary = 0,
                                  conductorSalary = 0,
                                  food = 0,
                                }) {
  const fuel = parseFloat(fuelAmount) || 0;
  const driver = parseFloat(driverSalary) || 0;
  const conductor = parseFloat(conductorSalary) || 0;
  const foods = parseFloat(food) || 0;

  return fuel + driver + conductor + foods;
}

function calculateTotalMonthlyExpenses({
                                         logsheets = [],
                                         otherExpenses = []
                                       }) {
  // Calculate logsheets total
  const logsheetsTotal = logsheets.reduce(
      (sum, logsheet) => sum + (parseFloat(logsheet.amount) || 0), 0);

  // Calculate other expenses total
  const otherExpensesTotal = otherExpenses.reduce(
      (sum, expense) => sum + (parseFloat(expense.amount) || 0), 0);

  return logsheetsTotal + otherExpensesTotal;
}

module.exports = router;
