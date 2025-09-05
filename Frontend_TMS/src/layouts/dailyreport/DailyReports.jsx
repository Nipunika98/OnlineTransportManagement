import React, { useState, useEffect, useRef } from 'react';
import Navbar from '../../components/navbar/Navbar';
import Sidenav from '../../components/sidenav/Sidenav';
import "./DailyReport.css";
import {
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Select,
  useToast,
  Tooltip as ChakraTooltip,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Button,
  Input,
  FormControl,
  FormLabel,
  Textarea
} from '@chakra-ui/react';
import { IoMdAdd } from "react-icons/io";
import { FcStatistics } from "react-icons/fc";
import AddDailyReportModal from './modals/AddDailyReportModal';
import axios from 'axios';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

function DailyReports() {
  const [isAddDailyReportModalOpen, setIsAddDailyReportModalOpen] = useState(false);
  const [isOtherExpensesModalOpen, setIsOtherExpensesModalOpen] = useState(false);
  const [isLogSheetsModalOpen, setIsLogSheetsModalOpen] = useState(false);
  const [editingReport, setEditingReport] = useState(null);
  const [editingExpense, setEditingExpense] = useState(null);
  const [editingLogSheet, setEditingLogSheet] = useState(null);
  const [dailyReportsData, setDailyReportsData] = useState([]);
  const [dailyReportStats, setDailyReportStats] = useState({
    totalReports: 0,
    completed: 0,
    inProgress: 0,
    pending: 0,
  });
  const [employees, setEmployees] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [conductors, setConductors] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const toast = useToast();
  const [userRole, setUserRole] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [expensesData, setExpensesData] = useState([]);
  const [areEmployeesLoaded, setAreEmployeesLoaded] = useState(false);
  const [otherExpensesForm, setOtherExpensesForm] = useState({
    description: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    note: '',
    vehicleNumber: ''
  });
  const [logSheetsForm, setLogSheetsForm] = useState({
    details: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    vehicleNumber: ''
  });

  // Full screen state and ref
  const [isTableFullScreen, setIsTableFullScreen] = useState(false);
  const tableContainerRef = useRef(null);

  const isAdmin = userRole === 'admin';

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  // Function to toggle full screen
  const toggleFullScreen = () => {
    if (!isTableFullScreen) {
      if (tableContainerRef.current.requestFullscreen) {
        tableContainerRef.current.requestFullscreen();
      } else if (tableContainerRef.current.webkitRequestFullscreen) {
        tableContainerRef.current.webkitRequestFullscreen(); // Safari
      } else if (tableContainerRef.current.msRequestFullscreen) {
        tableContainerRef.current.msRequestFullscreen(); // IE/Edge
      }
      setIsTableFullScreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen(); // Safari
      } else if (document.msExitFullscreen) {
        document.msExitFullscreen(); // IE/Edge
      }
      setIsTableFullScreen(false);
    }
  };

  // Listen for fullscreen change events
  useEffect(() => {
    const handleFullScreenChange = () => {
      setIsTableFullScreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullScreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullScreenChange);
    document.addEventListener('msfullscreenchange', handleFullScreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullScreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullScreenChange);
      document.removeEventListener('msfullscreenchange', handleFullScreenChange);
    };
  }, []);

  const getFilteredReports = () => {
    return dailyReportsData.filter(report => {
      const reportDate = new Date(report.date);
      return (
          (selectedVehicle === 'all' || report.vehicleNumber === selectedVehicle) &&
          reportDate.getMonth() + 1 === selectedMonth &&
          reportDate.getFullYear() === selectedYear
      );
    });
  };

  const getCurrentReports = () => {
    const filteredReports = getFilteredReports();
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    return filteredReports.slice(indexOfFirstItem, indexOfLastItem);
  };

  const handleMonthChange = (month) => {
    setSelectedMonth(month);
    setCurrentPage(1);
  };

  const handleYearChange = (year) => {
    setSelectedYear(year);
    setCurrentPage(1);
  };

  const getAvailableYears = () => {
    if (dailyReportsData.length === 0) return [selectedYear];

    const years = [];
    const dates = dailyReportsData.map(r => new Date(r.date).getTime());
    const earliestYear = new Date(Math.min(...dates)).getFullYear();
    const currentYear = new Date().getFullYear();

    for (let year = earliestYear; year <= currentYear; year++) {
      years.push(year);
    }

    return years;
  };

  const calculateVehicleStats = () => {
    const vehicleMap = {};
    const filteredReports = getFilteredReports();

    // Initialize vehicle map only with selected vehicle (or all vehicles)
    const vehiclesToProcess = selectedVehicle === 'all'
        ? vehicles
        : vehicles.filter(v => v.vehicleNumber === selectedVehicle);

    vehiclesToProcess.forEach(vehicle => {
      vehicleMap[vehicle.vehicleNumber] = {
        vehicleNumber: vehicle.vehicleNumber,
        totalExpenses: 0,
        totalBalance: 0,
        totalFuel: 0,
        totalLogs: 0,
        totalUpway: 0,
        totalDownway: 0,
        totalDriverSalary: 0,
        totalConductorSalary: 0,
        totalFood: 0,
        totalOtherExpenses: 0,
        totalServiceExpenses: 0,
        reportCount: 0
      };
    });

    // Add daily report data
    filteredReports.forEach(report => {
      if (vehicleMap[report.vehicleNumber]) {
        vehicleMap[report.vehicleNumber].totalExpenses += report.expenses || 0;
        vehicleMap[report.vehicleNumber].totalBalance += report.dailyBalance || 0;
        vehicleMap[report.vehicleNumber].totalFuel += report.fuelAmount || 0;
        vehicleMap[report.vehicleNumber].totalLogs += report.logsheetAmount || 0;
        vehicleMap[report.vehicleNumber].totalUpway += report.upwayAmount || 0;
        vehicleMap[report.vehicleNumber].totalDownway += report.downwayAmount || 0;
        vehicleMap[report.vehicleNumber].totalDriverSalary += report.driverSalary || 0;
        vehicleMap[report.vehicleNumber].totalConductorSalary += report.conductorSalary || 0;
        vehicleMap[report.vehicleNumber].totalFood += report.food || 0;

        const knownExpenses =
            (report.fuelAmount || 0) +
            (report.driverSalary || 0) +
            (report.conductorSalary || 0) +
            (report.food || 0) ;
        // (report.logsheetAmount || 0);

        vehicleMap[report.vehicleNumber].totalOtherExpenses +=
            (report.expenses || 0) - knownExpenses;

        vehicleMap[report.vehicleNumber].reportCount += 1;
      }
    });

    // Add service expenses from expenses module - with array check
    if (Array.isArray(expensesData)) {
      expensesData.forEach(expense => {
        if (!expense || !expense.vehicle) return;

        const expenseDate = new Date(expense.date);
        if (
            vehicleMap[expense.vehicle] &&
            expenseDate.getMonth() + 1 === selectedMonth &&
            expenseDate.getFullYear() === selectedYear
        ) {
          vehicleMap[expense.vehicle].totalServiceExpenses += expense.amount || 0;
          vehicleMap[expense.vehicle].totalExpenses += expense.amount || 0;
        }
      });
    }

    return Object.values(vehicleMap);
  };

  const calculatePieChartData = () => {
    const filteredReports = getFilteredReports();

    // Calculate totals from the reports
    const totalBalance = filteredReports.reduce((sum, report) => sum + (report.dailyBalance || 0), 0);

    // Calculate logsheets total
    const totalLogsheets = filteredReports.reduce((sum, report) => {
      return sum + (report.logsheets?.reduce((logSum, log) => logSum + (log.amount || 0), 0) || 0);
    }, 0);

    // Calculate other expenses total
    const totalOtherExpenses = filteredReports.reduce((sum, report) => {
      return sum + (report.otherExpenses?.reduce((expSum, exp) => expSum + (exp.amount || 0), 0) || 0);
    }, 0);

    // Calculate service expenses from expenses data
    const totalServiceExpenses = expensesData.reduce((sum, expense) => {
      if (!expense || !expense.vehicle) return sum;
      const expenseDate = new Date(expense.date);
      if (
          (selectedVehicle === 'all' || expense.vehicle === selectedVehicle) &&
          expenseDate.getMonth() + 1 === selectedMonth &&
          expenseDate.getFullYear() === selectedYear
      ) {
        return sum + (expense.amount || 0);
      }
      return sum;
    }, 0);

    // Total expenses is now the sum of these three components
    const totalExpenses = totalLogsheets + totalOtherExpenses + totalServiceExpenses;

    return [
      {
        name: 'Monthly Expenses',
        value: totalExpenses,
        color: '#FF6B6B'
      },
      {
        name: 'Monthly Balance',
        value: totalBalance,
        color: '#4ECDC4'
      }
    ];
  };

  const pieChartData = calculatePieChartData();
  const vehicleStats = calculateVehicleStats();
  const COLORS = ['#FF6B6B', '#4ECDC4'];

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      return (
          <div style={{
            backgroundColor: 'white',
            padding: '10px',
            border: '1px solid #ccc',
            borderRadius: '5px',
            boxShadow: '0 2px 5px rgba(0,0,0,0.1)'
          }}>
            <p style={{ margin: 0, fontWeight: 'bold' }}>{data.name}</p>
            <p style={{ margin: 0, color: data.payload.color }}>
              {formatCurrency(data.value)}
            </p>
            <p style={{ margin: 0, fontSize: '12px', color: '#666' }}>
              {((data.value / (pieChartData[0].value + pieChartData[1].value)) * 100).toFixed(1)}%
            </p>
          </div>
      );
    }
    return null;
  };

  const openAddDailyReportModal = () => {
    setEditingReport(null);
    setIsAddDailyReportModalOpen(true);
  };

  const openEditDailyReportModal = (report) => {
    setEditingReport(report);
    setIsAddDailyReportModalOpen(true);
  };

  const closeAddDailyReportModal = () => {
    setIsAddDailyReportModalOpen(false);
    setEditingReport(null);
    fetchDailyReports();
  };

  const openOtherExpensesModal = (expense = null) => {
    if (expense) {
      setEditingExpense(expense);
      setOtherExpensesForm({
        description: expense.description || '',
        amount: expense.amount || '',
        date: expense.date ? new Date(expense.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        note: expense.note || '',
        vehicleNumber: expense.vehicleNumber || (selectedVehicle === 'all' ? '' : selectedVehicle)
      });
    } else {
      setEditingExpense(null);
      setOtherExpensesForm({
        description: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        note: '',
        vehicleNumber: selectedVehicle === 'all' ? '' : selectedVehicle
      });
    }
    setIsOtherExpensesModalOpen(true);
  };

  const closeOtherExpensesModal = () => {
    setIsOtherExpensesModalOpen(false);
    setEditingExpense(null);
  };

  const openLogSheetsModal = (logSheet = null) => {
    if (logSheet) {
      setEditingLogSheet(logSheet);
      setLogSheetsForm({
        details: logSheet.details || '',
        amount: logSheet.amount || '',
        date: logSheet.date ? new Date(logSheet.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        vehicleNumber: logSheet.vehicleNumber || (selectedVehicle === 'all' ? '' : selectedVehicle)
      });
    } else {
      setEditingLogSheet(null);
      setLogSheetsForm({
        details: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        vehicleNumber: selectedVehicle === 'all' ? '' : selectedVehicle
      });
    }
    setIsLogSheetsModalOpen(true);
  };

  const closeLogSheetsModal = () => {
    setIsLogSheetsModalOpen(false);
    setEditingLogSheet(null);
  };

  const handleAddOtherExpense = async () => {
    try {
      // Prepare the data to be sent
      const expenseData = {
        description: otherExpensesForm.description,
        amount: parseFloat(otherExpensesForm.amount),
        date: otherExpensesForm.date,
        vehicleNumber: otherExpensesForm.vehicleNumber,
        note: otherExpensesForm.note
      };

      if (editingExpense) {
        // Update existing expense
        const response = await axios.put(`/api/other-expenses/${editingExpense._id}`, expenseData);

        if (response.data.success) {
          toast({
            title: 'Success',
            description: 'Other expense updated successfully',
            status: 'success',
            duration: 3000,
            isClosable: true,
          });
        }
      } else {
        // Create new expense
        const response = await axios.post('/api/other-expenses', expenseData);

        if (response.data.success) {
          toast({
            title: 'Success',
            description: 'Other expense added successfully',
            status: 'success',
            duration: 3000,
            isClosable: true,
          });
        }
      }
      closeOtherExpensesModal();
      fetchDailyReports();
      fetchExpenses();
    } catch (error) {
      console.error('Error saving other expense:', error);
      toast({
        title: 'Error',
        description: 'Failed to save other expense',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleAddLogSheet = async () => {
    try {
      // Prepare the data to be sent
      const logSheetData = {
        details: logSheetsForm.details,
        amount: parseFloat(logSheetsForm.amount),
        date: logSheetsForm.date,
        vehicleNumber: logSheetsForm.vehicleNumber
      };

      if (editingLogSheet) {
        // Update existing log sheet
        const response = await axios.put(`/api/logsheets/${editingLogSheet._id}`, logSheetData);

        if (response.data.success) {
          toast({
            title: 'Success',
            description: 'Log sheet updated successfully',
            status: 'success',
            duration: 3000,
            isClosable: true,
          });
        }
      } else {
        // Create new log sheet
        const response = await axios.post('/api/logsheets', logSheetData);

        if (response.data.success) {
          toast({
            title: 'Success',
            description: 'Log sheet added successfully',
            status: 'success',
            duration: 3000,
            isClosable: true,
          });
        }
      }
      closeLogSheetsModal();
      fetchDailyReports();
    } catch (error) {
      console.error('Error saving log sheet:', error);
      toast({
        title: 'Error',
        description: 'Failed to save log sheet',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };
  const fetchDailyReports = async () => {
    try {
      const response = await axios.get('/api/daily-reports');
      setDailyReportsData(response.data);
    } catch (error) {
      console.error('Error fetching daily reports:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch daily reports',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await axios.get('/api/employees');
      setEmployees(response.data);
      setAreEmployeesLoaded(true);

      const driversList = response.data.filter(e => e.workType === 'Driver' || e.workType === 'Both');
      const conductorsList = response.data.filter(e => e.workType === 'Conductor' || e.workType === 'Both');

      setDrivers(driversList);
      setConductors(conductorsList);
    } catch (error) {
      console.error('Error fetching employees:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch employee data',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const fetchVehicles = async () => {
    try {
      const response = await axios.get('/api/vehicles');
      setVehicles(response.data);
    } catch (error) {
      console.error('Error fetching vehicles:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch vehicle data',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleDeleteReport = async (id) => {
    if (!window.confirm('Are you sure you want to delete this report?')) return;

    try {
      await axios.delete(`/api/daily-report/${id}`);
      fetchDailyReports();
      toast({
        title: 'Success',
        description: 'Report deleted successfully',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      console.error('Error deleting report:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete report',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleDeleteOtherExpense = async (id, date, vehicleNumber) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return;

    try {
      // Pass date and vehicleNumber as query parameters
      await axios.delete(`/api/other-expenses/${id}?date=${date}&vehicleNumber=${vehicleNumber}`);
      fetchDailyReports();
      toast({
        title: 'Success',
        description: 'Expense deleted successfully',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      console.error('Error deleting expense:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete expense',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleDeleteLogSheet = async (id, date, vehicleNumber) => {
    if (!window.confirm('Are you sure you want to delete this log sheet?')) return;

    try {
      // Pass date and vehicleNumber as query parameters
      await axios.delete(`/api/logsheets/${id}?date=${date}&vehicleNumber=${vehicleNumber}`);
      fetchDailyReports();
      toast({
        title: 'Success',
        description: 'Log sheet deleted successfully',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      console.error('Error deleting log sheet:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete log sheet',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const getEmployeeNickname = (employeeId) => {
    if (!employeeId) return null;

    // If employeeId is an object with _id property (from daily report)
    const id = typeof employeeId === 'object' && employeeId !== null ? employeeId._id : employeeId;

    const emp = employees.find(e => e._id === id);
    return emp ? emp.nickname : null;
  };
  const getEmployeeDisplayName = (employee) => {
    console.log('Employee object:', employee);
    console.log('Employees state:', employees);

    if (!employee) return 'Unknown';

    const nickname = getEmployeeNickname(employee);
    console.log('Found nickname:', nickname);

    if (nickname) {
      return nickname;
    }

    if (typeof employee === 'object' && employee !== null && employee.firstName) {
      return employee.firstName;
    }

    return 'Unknown';
  };

  const getEmployeeName = (employee) => {
    if (!employee) return 'Unknown';

    if (typeof employee === 'object' && employee !== null) {
      return `${employee.firstName} ${employee.lastName || ''}`.trim();
    }

    const emp = employees.find(e => e._id === employee);
    return emp ? `${emp.firstName} ${emp.lastName || ''}`.trim() : 'Unknown';
  };

  const getVehicleNumber = (number) => {
    const vehicle = vehicles.find(v => v.vehicleNumber === number);
    return vehicle ? vehicle.vehicleNumber : number;
  };

  const handleExportPDF = () => {
    const formatCurrencyNoSymbol = (amount) => {
      return new Intl.NumberFormat('en-LK', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(amount);
    };

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    // Title and header info
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(16);
    doc.text('Daily Reports Summary', 148.5, 15, { align: 'center' });
    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 25);
    doc.text(`For: ${new Date(selectedYear, selectedMonth - 1, 1).toLocaleString('default', { month: 'long', year: 'numeric' })}`, 14, 30);
    if (selectedVehicle !== 'all') {
      doc.text(`Vehicle: ${selectedVehicle}`, 14, 35);
    }

    // Get data for the selected vehicle only
    const filteredReports = selectedVehicle === 'all'
        ? dailyReportsData.filter(report => {
          const reportDate = new Date(report.date);
          return (
              reportDate.getMonth() + 1 === selectedMonth &&
              reportDate.getFullYear() === selectedYear
          );
        })
        : dailyReportsData.filter(report => {
          const reportDate = new Date(report.date);
          return (
              report.vehicleNumber === selectedVehicle &&
              reportDate.getMonth() + 1 === selectedMonth &&
              reportDate.getFullYear() === selectedYear
          );
        });

    // Calculate totals for the selected vehicle
    const totalIncome = filteredReports.reduce((sum, report) => sum + (report.dailyBalance || 0), 0);
    const totalExpenses = filteredReports.reduce((sum, report) => sum + (report.expenses || 0), 0);

    // Calculate service expenses for the selected vehicle
    const serviceExpenses = expensesData.reduce((sum, expense) => {
      if (!expense || !expense.vehicle) return sum;
      const expenseDate = new Date(expense.date);
      if (
          (selectedVehicle === 'all' || expense.vehicle === selectedVehicle) &&
          expenseDate.getMonth() + 1 === selectedMonth &&
          expenseDate.getFullYear() === selectedYear
      ) {
        return sum + (expense.amount || 0);
      }
      return sum;
    }, 0);

    // Monthly summary table
    doc.setFontSize(12);
    doc.text('Monthly Summary:', 14, 45);
    doc.setFontSize(10);

    const summaryData = [
      ['Total Income:', formatCurrencyNoSymbol(pieChartData[1]?.value || 0)],
      ['Total Expenses:', formatCurrencyNoSymbol(pieChartData[0]?.value || 0)],
      ['Service Expenses:', formatCurrencyNoSymbol(vehicleStats.reduce((sum, v) => sum + v.totalServiceExpenses, 0))],
      ['Net Profit:', formatCurrencyNoSymbol(
          ((pieChartData[1]?.value || 0) - (pieChartData[0]?.value || 0))
      )]
    ];

    autoTable(doc, {
      startY: 50,
      head: [['Description', 'Amount']],
      body: summaryData,
      theme: 'grid',
      headStyles: {
        fillColor: [41, 128, 185],
        textColor: 255,
        fontSize: 10,
        fontStyle: 'bold'
      },
      styles: {
        fontSize: 9,
        cellPadding: 3,
        overflow: 'linebreak'
      },
      columnStyles: {
        0: { cellWidth: 60, fontStyle: 'bold' },
        1: { cellWidth: 60, halign: 'right' }
      },
      margin: { left: 14 }
    });

    // Main report table - Vehicle specific
    const reportData = filteredReports.map(report => {
      const otherExpensesTotal = report.otherExpenses?.reduce((sum, exp) => sum + (exp.amount || 0), 0) || 0;
      const otherExpensesDescriptions = report.otherExpenses?.map(exp => exp.description).join(', ') || 'None';
      return [
        new Date(report.date).toLocaleDateString(),
        report.vehicleNumber,
        report.driverName || getEmployeeName(report.driverId),
        report.conductorName || getEmployeeName(report.conductorId),
        formatCurrencyNoSymbol(report.fuelAmount || 0),
        formatCurrencyNoSymbol(report.upwayAmount),
        formatCurrencyNoSymbol(report.downwayAmount),
        formatCurrencyNoSymbol(report.driverSalary),
        formatCurrencyNoSymbol(report.conductorSalary),
        formatCurrencyNoSymbol(report.food || 0),
        report.logsheetDetails || 'N/A',
        formatCurrencyNoSymbol(report.logsheetAmount || 0),
        otherExpensesDescriptions, // Changed from count to actual descriptions
        formatCurrencyNoSymbol(otherExpensesTotal),
        formatCurrencyNoSymbol(report.dailyBalance),
        report.specialNotes?.substring(0, 30) + (report.specialNotes?.length > 30 ? '...' : '') || 'N/A'
      ];
    });

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 15,
      head: [[
        'Date', 'Vehicle', 'Driver', 'Conductor', 'Fuel', 'Upway',
        'Downway', 'D.Salary', 'C.Salary', 'Food', 'Log Details',
        'Log Amount', 'Other Expenses', 'Other Exp. Total', 'Balance', 'Notes'
      ]],
      body: reportData,
      theme: 'grid',
      headStyles: {
        fillColor: [41, 128, 185],
        textColor: 255,
        fontSize: 8,
        fontStyle: 'bold'
      },
      styles: {
        fontSize: 7,
        cellPadding: 2,
        overflow: 'linebreak'
      },
      columnStyles: {
        0: { cellWidth: 15 }, 1: { cellWidth: 15 }, 2: { cellWidth: 25 }, 3: { cellWidth: 25 },
        4: { cellWidth: 15 }, 5: { cellWidth: 15 }, 6: { cellWidth: 15 }, 7: { cellWidth: 15 },
        8: { cellWidth: 15 }, 9: { cellWidth: 15 }, 10: { cellWidth: 20 }, 11: { cellWidth: 15 },
        12: { cellWidth: 20 }, 13: { cellWidth: 20 }, 14: { cellWidth: 20 }, 15: { cellWidth: 20 }
      },
      margin: { left: 5, right: 5 },
      pageBreak: 'auto',
      didDrawPage: (data) => {
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(`Page ${data.pageCount}`, data.settings.margin.left, doc.internal.pageSize.height - 5);
      }
    });

    // Combined other expenses table - Vehicle specific
    const allOtherExpenses = filteredReports.flatMap(report => {
      if (!report.otherExpenses?.length) return [];
      return report.otherExpenses
          .filter(exp =>
              exp.description && // Must have description
              exp.description.trim() !== '' && // Description not empty
              (exp.amount || 0) > 0 // Amount must be greater than 0
          )
          .map(exp => ({
            ...exp,
            reportDate: report.date,
            vehicleNumber: report.vehicleNumber
          }));
    });

    if (allOtherExpenses.length > 0) {
      doc.addPage('landscape');
      doc.setFontSize(14);
      doc.text('All Other Expenses Summary', 148.5, 15, { align: 'center' });
      doc.setFontSize(10);
      doc.text(`Total Other Expenses: ${formatCurrencyNoSymbol(
          allOtherExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0)
      )}`, 14, 25);

      const expenseData = allOtherExpenses.map(exp => [
        new Date(exp.reportDate).toLocaleDateString(),
        exp.vehicleNumber,
        // exp.driverName,
        exp.description || 'No description',
        formatCurrencyNoSymbol(exp.amount || 0),
        // exp.date ? new Date(exp.date).toLocaleDateString() : 'N/A',
        // exp.note?.substring(0, 50) + (exp.note?.length > 50 ? '...' : '') || 'N/A'
      ]);

      autoTable(doc, {
        startY: 35,
        head: [['Report Date', 'Vehicle', 'Description', 'Amount']],
        body: expenseData,
        theme: 'grid',
        headStyles: {
          fillColor: [52, 152, 219],
          textColor: 255,
          fontSize: 8
        },
        styles: {
          fontSize: 7,
          cellPadding: 2
        },
        columnStyles: {
          0: { cellWidth: 20 },
          1: { cellWidth: 20 },
          2: { cellWidth: 50 },
          3: { cellWidth: 25, halign: 'right' },

        },
        margin: { left: 14 }
      });
    }
// Combined log sheets table - Vehicle specific
    const allLogSheets = filteredReports.flatMap(report => {
      if (!report.logsheets?.length) return [];
      return report.logsheets
          .filter(log =>
              log.details && // Must have details
              log.details.trim() !== '' && // Details not empty
              (log.amount || 0) > 0 // Amount must be greater than 0
          )
          .map(log => ({
            ...log,
            reportDate: report.date,
            vehicleNumber: report.vehicleNumber
          }));
    });

    if (allLogSheets.length > 0) {
      doc.addPage('landscape');
      doc.setFontSize(14);
      doc.text('All Log Sheets Summary', 148.5, 15, { align: 'center' });
      doc.setFontSize(10);
      doc.text(`Total Log Sheets Amount: ${formatCurrencyNoSymbol(
          allLogSheets.reduce((sum, log) => sum + (log.amount || 0), 0)
      )}`, 14, 25);

      const logSheetData = allLogSheets.map(log => [
        new Date(log.reportDate).toLocaleDateString(),
        log.vehicleNumber,
        log.details || 'No details',
        formatCurrencyNoSymbol(log.amount || 0),
      ]);

      autoTable(doc, {
        startY: 35,
        head: [['Report Date', 'Vehicle', 'Details', 'Amount']],
        body: logSheetData,
        theme: 'grid',
        headStyles: {
          fillColor: [41, 128, 185],
          textColor: 255,
          fontSize: 8
        },
        styles: {
          fontSize: 7,
          cellPadding: 2
        },
        columnStyles: {
          0: { cellWidth: 20 },
          1: { cellWidth: 20 },
          2: { cellWidth: 50 },
          3: { cellWidth: 25, halign: 'right' },
        },
        margin: { left: 14 }
      });
    }
    // Vehicle stats section
    if (selectedVehicle === 'all' && vehicleStats.length > 0) {
      doc.addPage('landscape');
      doc.setFontSize(12);
      doc.text('Vehicle-wise Monthly Summary', 148.5, 15, { align: 'center' });

      autoTable(doc, {
        startY: 25,
        head: [['Vehicle', 'Reports', 'Expenses', 'Balance', 'Fuel', 'Upway', 'Downway']],
        body: vehicleStats.map(vehicle => [
          vehicle.vehicleNumber,
          vehicle.reportCount,
          formatCurrencyNoSymbol(vehicle.totalExpenses),
          formatCurrencyNoSymbol(vehicle.totalBalance),
          formatCurrencyNoSymbol(vehicle.totalFuel),
          formatCurrencyNoSymbol(vehicle.totalUpway),
          formatCurrencyNoSymbol(vehicle.totalDownway)
        ]),
        theme: 'grid',
        headStyles: {
          fillColor: [41, 128, 185],
          textColor: 255,
          fontSize: 8
        },
        styles: {
          fontSize: 7,
          cellPadding: 2
        },
        columnStyles: {
          0: { cellWidth: 30 }, 1: { cellWidth: 18 }, 2: { cellWidth: 25 },
          3: { cellWidth: 25 }, 4: { cellWidth: 20 }, 5: { cellWidth: 20 }, 6: { cellWidth: 20 }
        },
        margin: { left: 14, right: 14 }
      });
    }

    doc.save(`daily-reports-${selectedMonth}-${selectedYear}-${selectedVehicle === 'all' ? 'all' : selectedVehicle}.pdf`);
  };
  const fetchExpenses = async () => {
    try {
      const response = await axios.get('/api/expenses');
      // Handle different response structures
      const data = response.data?.data || response.data?.expenses || response.data || [];
      setExpensesData(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching expenses:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch service expenses',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      setExpensesData([]);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const role = localStorage.getItem('tm_role');
        setUserRole(role);

        // Fetch employees first, then daily reports
        await fetchEmployees();
        await Promise.all([
          fetchDailyReports(),
          fetchVehicles(),
          fetchExpenses()
        ]);
      } catch (error) {
        console.error('Error initializing data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  if (isLoading) {
    return (
        <div className='app-main-container'>
          <div className='app-main-left-container'><Sidenav /></div>
          <div className='app-main-right-container'>
            <Navbar />
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
              <p>Loading daily reports...</p>
            </div>
          </div>
        </div>
    );
  }

  return (
      <>
        <AddDailyReportModal
            key={editingReport ? editingReport._id : 'new'}
            isOpen={isAddDailyReportModalOpen}
            onClose={closeAddDailyReportModal}
            editingReport={editingReport}
            drivers={drivers}
            conductors={conductors}
            vehicles={vehicles}
        />

        {/* Other Expenses Modal */}
        <Modal isOpen={isOtherExpensesModalOpen} onClose={closeOtherExpensesModal}>
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>{editingExpense ? 'Edit Other Expense' : 'Add Other Expense'}</ModalHeader>
            <ModalCloseButton />
            <ModalBody pb={6}>
              <FormControl mt={4}>
                <FormLabel>Date</FormLabel>
                <Input
                    type="date"
                    value={otherExpensesForm.date}
                    onChange={(e) => setOtherExpensesForm({...otherExpensesForm, date: e.target.value})}
                    isDisabled={!!editingExpense} // Disable when editing
                />
              </FormControl>

              <FormControl mt={4}>
                <FormLabel>Vehicle Number</FormLabel>
                <Select
                    value={otherExpensesForm.vehicleNumber}
                    onChange={(e) => setOtherExpensesForm({...otherExpensesForm, vehicleNumber: e.target.value})}
                    placeholder="Select vehicle"
                >
                  {vehicles.map(vehicle => (
                      <option key={vehicle._id} value={vehicle.vehicleNumber}>
                        {vehicle.vehicleNumber}
                      </option>
                  ))}
                </Select>
              </FormControl>
              <FormControl>
                <FormLabel>Description</FormLabel>
                <Input
                    value={otherExpensesForm.description}
                    onChange={(e) => setOtherExpensesForm({...otherExpensesForm, description: e.target.value})}
                    placeholder="Enter expense description"
                />
              </FormControl>

              <FormControl mt={4}>
                <FormLabel>Amount (LKR)</FormLabel>
                <Input
                    type="number"
                    value={otherExpensesForm.amount}
                    onChange={(e) => setOtherExpensesForm({...otherExpensesForm, amount: e.target.value})}
                    placeholder="Enter amount"
                />
              </FormControl>
              <FormControl mt={4}>
                <FormLabel>Note (Optional)</FormLabel>
                <Textarea
                    value={otherExpensesForm.note}
                    onChange={(e) => setOtherExpensesForm({...otherExpensesForm, note: e.target.value})}
                    placeholder="Add any additional notes"
                />
              </FormControl>
            </ModalBody>

            <ModalFooter>
              <Button colorScheme='blue' mr={3} onClick={handleAddOtherExpense}>
                {editingExpense ? 'Update' : 'Save'}
              </Button>
              <Button onClick={closeOtherExpensesModal}>Cancel</Button>
            </ModalFooter>
          </ModalContent>
        </Modal>

        {/* Log Sheets Modal */}
        <Modal isOpen={isLogSheetsModalOpen} onClose={closeLogSheetsModal}>
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>{editingLogSheet ? 'Edit Log Sheet' : 'Add Log Sheet'}</ModalHeader>
            <ModalCloseButton />
            <ModalBody pb={6}>
              <FormControl mt={4}>
                <FormLabel>Date</FormLabel>
                <Input
                    type="date"
                    value={logSheetsForm.date}
                    onChange={(e) => setLogSheetsForm({...logSheetsForm, date: e.target.value})}
                    isDisabled={!!editingLogSheet}
                />
              </FormControl>

              <FormControl mt={4}>
                <FormLabel>Vehicle Number</FormLabel>
                <Select
                    value={logSheetsForm.vehicleNumber}
                    onChange={(e) => setLogSheetsForm({...logSheetsForm, vehicleNumber: e.target.value})}
                    placeholder="Select vehicle"
                >
                  {vehicles.map(vehicle => (
                      <option key={vehicle._id} value={vehicle.vehicleNumber}>
                        {vehicle.vehicleNumber}
                      </option>
                  ))}
                </Select>
              </FormControl>

              <FormControl>
                <FormLabel>Description</FormLabel>
                <Select
                    value={logSheetsForm.details}
                    onChange={(e) => setLogSheetsForm({...logSheetsForm, details: e.target.value})}
                    placeholder="Select description"
                >
                  <option value="From Matara">From Matara</option>
                  <option value="From Monaragala">From Monaragala</option>
                </Select>
              </FormControl>

              <FormControl mt={4}>
                <FormLabel>Amount (LKR)</FormLabel>
                <Input
                    type="number"
                    value={logSheetsForm.amount}
                    onChange={(e) => setLogSheetsForm({...logSheetsForm, amount: e.target.value})}
                    placeholder="Enter amount"
                />
              </FormControl>
            </ModalBody>

            <ModalFooter>
              <Button colorScheme='blue' mr={3} onClick={handleAddLogSheet}>
                {editingLogSheet ? 'Update' : 'Save'}
              </Button>
              <Button onClick={closeLogSheetsModal}>Cancel</Button>
            </ModalFooter>
          </ModalContent>
        </Modal>


        <div className='app-main-container'>
          <div className='app-main-left-container'><Sidenav /></div>
          <div className='app-main-right-container'>
            <Navbar />

            <div className='task-status-card-container' style={{ marginTop: '20px' }}>
              <div className='add-task-inner-div'>
                <FcStatistics className='task-stats' />
                <p className='todo-text'>Vehicle Financial Analysis</p>
                <div style={{ marginLeft: 'auto' }}>
                  <Select
                      value={selectedVehicle}
                      onChange={(e) => setSelectedVehicle(e.target.value)}
                      size="sm"
                      width="200px"
                  >
                    <option value="all">All Vehicles</option>
                    {vehicles.map(vehicle => (
                        <option key={vehicle._id} value={vehicle.vehicleNumber}>
                          {vehicle.vehicleNumber}
                        </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: 'white',
                padding: '20px',
                borderRadius: '10px',
                boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
              }}>
                <div style={{ width: '600px', height: '300px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                          data={pieChartData}
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}
                      >
                        {pieChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '15px',
                  minWidth: '250px'
                }}>
                  <div style={{
                    padding: '15px',
                    backgroundColor: '#FF6B6B',
                    color: 'white',
                    borderRadius: '8px',
                    textAlign: 'center'
                  }}>
                    <h3 style={{ margin: '0 0 5px 0', fontSize: '16px' }}>Monthly Expenses</h3>
                    <p style={{ margin: 0, fontSize: '20px', fontWeight: 'bold' }}>
                      {formatCurrency(pieChartData[0]?.value || 0)}
                    </p>
                  </div>
                  <div style={{
                    padding: '15px',
                    backgroundColor: '#4ECDC4',
                    color: 'white',
                    borderRadius: '8px',
                    textAlign: 'center'
                  }}>
                    <h3 style={{ margin: '0 0 5px 0', fontSize: '16px' }}>Monthly Balance</h3>
                    <p style={{ margin: 0, fontSize: '20px', fontWeight: 'bold' }}>
                      {formatCurrency(pieChartData[1]?.value || 0)}
                    </p>
                  </div>
                  <div style={{
                    padding: '15px',
                    backgroundColor: '#f8f9fa',
                    border: '2px solid #e9ecef',
                    borderRadius: '8px',
                    textAlign: 'center'
                  }}>
                    <h3 style={{ margin: '0 0 5px 0', fontSize: '16px', color: '#333' }}>Net Total (Monthly Balance + Monthly Expense)</h3>
                    <p style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', color: '#333' }}>
                      {formatCurrency((pieChartData[0]?.value || 0) + (pieChartData[1]?.value || 0))}
                    </p>
                  </div>
                </div>
              </div>

              <div style={{
                marginTop: '20px',
                padding: '15px',
                backgroundColor: '#f8f9fa',
                borderRadius: '8px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                <h3 style={{ marginBottom: '15px', textAlign: 'center' }}>
                  Monthly Summary - {new Date(selectedYear, selectedMonth - 1, 1).toLocaleString('default', { month: 'long', year: 'numeric' })}
                </h3>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-around',
                  flexWrap: 'wrap',
                  gap: '15px'
                }}>
                  <div style={{
                    padding: '15px',
                    backgroundColor: '#4ECDC4',
                    color: 'white',
                    borderRadius: '8px',
                    minWidth: '200px',
                    textAlign: 'center'
                  }}>
                    <h4 style={{ margin: '0 0 5px 0' }}>Total Income</h4>
                    <p style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>
                      {formatCurrency(pieChartData[1]?.value || 0)}
                    </p>
                  </div>
                  <div style={{
                    padding: '15px',
                    backgroundColor: '#FF6B6B',
                    color: 'white',
                    borderRadius: '8px',
                    minWidth: '200px',
                    textAlign: 'center'
                  }}>
                    <h4 style={{ margin: '0 0 5px 0' }}>Total Expenses</h4>
                    <p style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>
                      {formatCurrency(pieChartData[0]?.value || 0)}
                    </p>
                  </div>
                  <div style={{
                    padding: '15px',
                    backgroundColor: '#6c757d',
                    color: 'white',
                    borderRadius: '8px',
                    minWidth: '200px',
                    textAlign: 'center'
                  }}>
                    <h4 style={{ margin: '0 0 5px 0' }}>Net Profit</h4>
                    <p style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>
                      {formatCurrency((pieChartData[1]?.value || 0) - (pieChartData[0]?.value || 0))}
                    </p>
                  </div>
                </div>
              </div>

              {selectedVehicle === 'all' && (
                  <div style={{ marginTop: '30px' }}>
                    <h3 style={{
                      marginBottom: '15px',
                      padding: '10px',
                      backgroundColor: '#f8f9fa',
                      borderRadius: '8px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                    }}>
                      Detailed Monthly Financial Summary by Vehicle
                    </h3>
                    <TableContainer>
                      <Table variant='striped' colorScheme='gray' size='sm'>
                        <Thead>
                          <Tr>
                            <Th>Vehicle</Th>
                            <Th isNumeric>Reports</Th>
                            <Th isNumeric>Total Balance</Th>
                            <Th isNumeric>Fuel</Th>
                            <Th isNumeric>Driver Salary</Th>
                            <Th isNumeric>Conductor Salary</Th>
                            <Th isNumeric>Food</Th>
                            <Th isNumeric>Log Sheets</Th>
                            <Th isNumeric>Other Expenses</Th>
                            <Th isNumeric>Service Expenses</Th>
                            <Th isNumeric>Net Profit</Th>
                          </Tr>
                        </Thead>
                        <Tbody>
                          {vehicleStats.map(vehicle => {
                            // Correctly calculate log sheets by summing all logsheets arrays
                            const filteredReports = dailyReportsData.filter(report =>
                                report.vehicleNumber === vehicle.vehicleNumber &&
                                new Date(report.date).getMonth() + 1 === selectedMonth &&
                                new Date(report.date).getFullYear() === selectedYear
                            );

                            const totalLogSheets = filteredReports.reduce((sum, report) => {
                              if (report.logsheets && report.logsheets.length > 0) {
                                return sum + report.logsheets.reduce((logSum, log) => logSum + (log.amount || 0), 0);
                              }
                              return sum;
                            }, 0);

                            const totalOtherExpenses = filteredReports.reduce((sum, report) => {
                              if (report.otherExpenses && report.otherExpenses.length > 0) {
                                return sum + report.otherExpenses.reduce((expSum, exp) => expSum + (exp.amount || 0), 0);
                              }
                              return sum;
                            }, 0);

                            // New net profit calculation: balance - log sheets - other expenses - service expenses
                            const netProfit = vehicle.totalBalance - totalLogSheets - totalOtherExpenses - vehicle.totalServiceExpenses;

                            return (
                                <Tr key={vehicle.vehicleNumber}>
                                  <Td>{vehicle.vehicleNumber}</Td>
                                  <Td isNumeric>{vehicle.reportCount}</Td>
                                  <Td isNumeric style={{ color: '#4ECDC4', fontWeight: 'bold' }}>
                                    {formatCurrency(vehicle.totalBalance)}
                                  </Td>
                                  <Td isNumeric>{formatCurrency(vehicle.totalFuel)}</Td>
                                  <Td isNumeric>{formatCurrency(vehicle.totalDriverSalary)}</Td>
                                  <Td isNumeric>{formatCurrency(vehicle.totalConductorSalary)}</Td>
                                  <Td isNumeric>{formatCurrency(vehicle.totalFood)}</Td>
                                  <Td isNumeric>{formatCurrency(totalLogSheets)}</Td>
                                  <Td isNumeric>{formatCurrency(totalOtherExpenses)}</Td>
                                  <Td isNumeric>{formatCurrency(vehicle.totalServiceExpenses)}</Td>
                                  <Td isNumeric style={{
                                    color: netProfit >= 0 ? 'green' : 'red',
                                    fontWeight: 'bold'
                                  }}>
                                    {formatCurrency(netProfit)}
                                  </Td>
                                </Tr>
                            );
                          })}
                          {/* Add a totals row */}
                          {vehicleStats.length > 0 && (
                              <Tr style={{ backgroundColor: '#f0f0f0' }}>
                                <Td style={{ fontWeight: 'bold' }}>TOTAL</Td>
                                <Td isNumeric style={{ fontWeight: 'bold' }}>
                                  {vehicleStats.reduce((sum, v) => sum + v.reportCount, 0)}
                                </Td>
                                <Td isNumeric style={{ color: '#4ECDC4', fontWeight: 'bold' }}>
                                  {formatCurrency(vehicleStats.reduce((sum, v) => sum + v.totalBalance, 0))}
                                </Td>
                                <Td isNumeric style={{ fontWeight: 'bold' }}>
                                  {formatCurrency(vehicleStats.reduce((sum, v) => sum + v.totalFuel, 0))}
                                </Td>
                                <Td isNumeric style={{ fontWeight: 'bold' }}>
                                  {formatCurrency(vehicleStats.reduce((sum, v) => sum + v.totalDriverSalary, 0))}
                                </Td>
                                <Td isNumeric style={{ fontWeight: 'bold' }}>
                                  {formatCurrency(vehicleStats.reduce((sum, v) => sum + v.totalConductorSalary, 0))}
                                </Td>
                                <Td isNumeric style={{ fontWeight: 'bold' }}>
                                  {formatCurrency(vehicleStats.reduce((sum, v) => sum + v.totalFood, 0))}
                                </Td>
                                <Td isNumeric style={{ fontWeight: 'bold' }}>
                                  {formatCurrency(
                                      vehicleStats.reduce((sum, v) => {
                                        const filteredReports = dailyReportsData.filter(report =>
                                            report.vehicleNumber === v.vehicleNumber &&
                                            new Date(report.date).getMonth() + 1 === selectedMonth &&
                                            new Date(report.date).getFullYear() === selectedYear
                                        );
                                        return sum + filteredReports.reduce((reportSum, report) => {
                                          if (report.logsheets && report.logsheets.length > 0) {
                                            return reportSum + report.logsheets.reduce((logSum, log) => logSum + (log.amount || 0), 0);
                                          }
                                          return reportSum;
                                        }, 0);
                                      }, 0)
                                  )}
                                </Td>
                                <Td isNumeric style={{ fontWeight: 'bold' }}>
                                  {formatCurrency(
                                      vehicleStats.reduce((sum, v) => {
                                        const filteredReports = dailyReportsData.filter(report =>
                                            report.vehicleNumber === v.vehicleNumber &&
                                            new Date(report.date).getMonth() + 1 === selectedMonth &&
                                            new Date(report.date).getFullYear() === selectedYear
                                        );
                                        return sum + filteredReports.reduce((reportSum, report) => {
                                          if (report.otherExpenses && report.otherExpenses.length > 0) {
                                            return reportSum + report.otherExpenses.reduce((expSum, exp) => expSum + (exp.amount || 0), 0);
                                          }
                                          return reportSum;
                                        }, 0);
                                      }, 0)
                                  )}
                                </Td>
                                <Td isNumeric style={{ fontWeight: 'bold' }}>
                                  {formatCurrency(vehicleStats.reduce((sum, v) => sum + v.totalServiceExpenses, 0))}
                                </Td>
                                <Td isNumeric style={{
                                  color: vehicleStats.reduce((sum, v) => {
                                    const filteredReports = dailyReportsData.filter(report =>
                                        report.vehicleNumber === v.vehicleNumber &&
                                        new Date(report.date).getMonth() + 1 === selectedMonth &&
                                        new Date(report.date).getFullYear() === selectedYear
                                    );
                                    const totalLogSheets = filteredReports.reduce((reportSum, report) => {
                                      if (report.logsheets && report.logsheets.length > 0) {
                                        return reportSum + report.logsheets.reduce((logSum, log) => logSum + (log.amount || 0), 0);
                                      }
                                      return reportSum;
                                    }, 0);
                                    const totalOtherExpenses = filteredReports.reduce((reportSum, report) => {
                                      if (report.otherExpenses && report.otherExpenses.length > 0) {
                                        return reportSum + report.otherExpenses.reduce((expSum, exp) => expSum + (exp.amount || 0), 0);
                                      }
                                      return reportSum;
                                    }, 0);
                                    return sum + (v.totalBalance - totalLogSheets - totalOtherExpenses - v.totalServiceExpenses);
                                  }, 0) >= 0 ? 'green' : 'red',
                                  fontWeight: 'bold'
                                }}>
                                  {formatCurrency(
                                      vehicleStats.reduce((sum, v) => {
                                        const filteredReports = dailyReportsData.filter(report =>
                                            report.vehicleNumber === v.vehicleNumber &&
                                            new Date(report.date).getMonth() + 1 === selectedMonth &&
                                            new Date(report.date).getFullYear() === selectedYear
                                        );
                                        const totalLogSheets = filteredReports.reduce((reportSum, report) => {
                                          if (report.logsheets && report.logsheets.length > 0) {
                                            return reportSum + report.logsheets.reduce((logSum, log) => logSum + (log.amount || 0), 0);
                                          }
                                          return reportSum;
                                        }, 0);
                                        const totalOtherExpenses = filteredReports.reduce((reportSum, report) => {
                                          if (report.otherExpenses && report.otherExpenses.length > 0) {
                                            return reportSum + report.otherExpenses.reduce((expSum, exp) => expSum + (exp.amount || 0), 0);
                                          }
                                          return reportSum;
                                        }, 0);
                                        return sum + (v.totalBalance - totalLogSheets - totalOtherExpenses - v.totalServiceExpenses);
                                      }, 0)
                                  )}
                                </Td>
                              </Tr>
                          )}
                        </Tbody>
                      </Table>
                    </TableContainer>
                  </div>
              )}
            </div>

            <div className='table-main-header'>
              <p className='table-header-text'>Daily Reports</p>
              <div className='table-header-actions'>
                <button className='table-btn' onClick={handleExportPDF}>Export PDF</button>
                <button className='table-btn' onClick={toggleFullScreen}>
                  {isTableFullScreen ? 'Exit Full Screen' : 'Full Screen'}
                </button>
                <button className='table-btn' onClick={openAddDailyReportModal}>
                  <IoMdAdd style={{ marginRight: '5px' }} /> Add Report
                </button>
              </div>
            </div>

            <TableContainer
                className='table-main-container'
                ref={tableContainerRef}
                style={isTableFullScreen ? {
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  width: '100vw',
                  height: '100vh',
                  zIndex: 9999,
                  backgroundColor: 'white',
                  overflow: 'auto',
                  padding: '20px'
                } : {}}
            >
              {/* Add a close button for full screen mode */}
              {isTableFullScreen && (
                  <div style={{
                    position: 'sticky',
                    top: 0,
                    backgroundColor: 'white',
                    padding: '10px',
                    zIndex: 100,
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    marginBottom: '15px'
                  }}>
                    <button
                        onClick={toggleFullScreen}
                        style={{
                          padding: '8px 16px',
                          backgroundColor: '#e53e3e',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontWeight: 'bold'
                        }}
                    >
                      Exit Full Screen
                    </button>
                  </div>
              )}

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: '#f8f9fa',
                padding: '12px 16px',
                borderRadius: '8px',
                marginBottom: '16px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    color: '#2d3748',
                    marginRight: '8px'
                  }}>
                    Filter Reports:
                  </span>

                  <Select
                      value={selectedMonth}
                      onChange={(e) => handleMonthChange(parseInt(e.target.value))}
                      width="140px"
                      size="sm"
                      variant="filled"
                      focusBorderColor="blue.500"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                        <option key={month} value={month}>
                          {new Date(2000, month - 1, 1).toLocaleString('default', { month: 'long' })}
                        </option>
                    ))}
                  </Select>

                  <Select
                      value={selectedYear}
                      onChange={(e) => handleYearChange(parseInt(e.target.value))}
                      width="100px"
                      size="sm"
                      variant="filled"
                      focusBorderColor="blue.500"
                  >
                    {getAvailableYears().map(year => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                    ))}
                  </Select>
                </div>

                <button
                    onClick={() => {
                      setSelectedMonth(new Date().getMonth() + 1);
                      setSelectedYear(new Date().getFullYear());
                    }}
                    style={{
                      padding: '6px 12px',
                      backgroundColor: '#e2e8f0',
                      color: '#2d3748',
                      border: 'none',
                      borderRadius: '4px',
                      fontSize: '14px',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      ':hover': {
                        backgroundColor: '#cbd5e0'
                      }
                    }}
                >
                  Reset Filters
                </button>
              </div>

              <Table variant='striped' colorScheme='gray' size={isTableFullScreen ? 'md' : 'sm'}>
                <Thead>
                  <Tr>
                    <Th>Date</Th>
                    <Th>Vehicle</Th>
                    <Th>Driver</Th>
                    <Th>Conductor</Th>
                    <Th>Fuel Amount</Th>
                    <Th>Upway</Th>
                    <Th>Downway</Th>
                    <Th>Driver Salary</Th>
                    <Th>Conductor Salary</Th>
                    <Th>Food</Th>
                    <Th>Log Sheet</Th>
                    <Th>Other Expenses</Th>
                    <Th>Daily Balance</Th>
                    <Th>Special Notes</Th>
                    {isAdmin && <Th>Actions</Th>}
                  </Tr>
                </Thead>
                <Tbody>
                  {getCurrentReports().map((report) => (
                      <Tr key={report._id}>
                        <Td>{new Date(report.date).toLocaleDateString()}</Td>
                        <Td>{getVehicleNumber(report.vehicleNumber)}</Td>
                        <Td>{ getEmployeeDisplayName(report.driverId)}</Td>
                        <Td>{ getEmployeeDisplayName(report.conductorId)}</Td>
                        <Td>{formatCurrency(report.fuelAmount || 0)}</Td>
                        <Td>{formatCurrency(report.upwayAmount)}</Td>
                        <Td>{formatCurrency(report.downwayAmount)}</Td>
                        <Td>{formatCurrency(report.driverSalary)}</Td>
                        <Td>{formatCurrency(report.conductorSalary)}</Td>
                        <Td>{formatCurrency(report.food || 0)}</Td>
                        <Td>
                          <ChakraTooltip
                              label={
                                report.logsheets?.length > 0 ?
                                    report.logsheets.map(ls => `${ls.details}: ${formatCurrency(ls.amount)}`).join('\n') :
                                    'No log sheets'
                              }
                              placement="top"
                              hasArrow
                          >
                            <div>
                              {report.logsheets?.length > 0 ? (
                                  <>
                                    {report.logsheets.length} entries<br />
                                    Total: {formatCurrency(report.logsheets.reduce((sum, ls) => sum + ls.amount, 0))}
                                  </>
                              ) : 'N/A'}
                            </div>
                          </ChakraTooltip>
                        </Td>

                        <Td>
                          <ChakraTooltip
                              label={
                                report.otherExpenses?.length > 0 ?
                                    report.otherExpenses.map(exp => `${exp.description}: ${formatCurrency(exp.amount)}`).join('\n') :
                                    'No other expenses'
                              }
                              placement="top"
                              hasArrow
                          >
                            <div>
                              {report.otherExpenses?.length > 0 ? (
                                  <>
                                    {report.otherExpenses.length} {report.otherExpenses.length === 1 ? 'entry' : 'entries'}<br />
                                    Total: {formatCurrency(report.otherExpenses.reduce((sum, exp) => sum + exp.amount, 0))}
                                    <br />
                                    <small style={{color: 'Red'}}>
                                      {report.otherExpenses.map(exp => exp.description).join(', ')}
                                    </small>
                                  </>
                              ) : 'N/A'}
                            </div>
                          </ChakraTooltip>
                        </Td>
                        <Td>{formatCurrency(report.dailyBalance)}</Td>
                        <Td style={{ maxWidth: '150px', whiteSpace: 'pre-wrap' }}>
                          {report.specialNotes || 'N/A'}
                        </Td>
                        {isAdmin && (
                            <Td>
                              <button
                                  className='table-action-btn'
                                  onClick={() => openEditDailyReportModal(report)}
                                  style={{ marginRight: '6px' }}
                              >
                                Edit
                              </button>
                              <button
                                  className='table-action-btn table-delete-btn'
                                  onClick={() => handleDeleteReport(report._id)}
                              >
                                Delete
                              </button>
                            </Td>
                        )}
                      </Tr>
                  ))}
                </Tbody>
              </Table>

              <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '10px',
                marginTop: '20px',
                padding: '10px'
              }}>
                <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className='table-btn'
                >
                  Previous
                </button>

                <span>
                  Page {currentPage} of {Math.ceil(getFilteredReports().length / itemsPerPage) || 1}
                </span>

                <button
                    onClick={() => setCurrentPage(prev =>
                        Math.min(prev + 1, Math.ceil(getFilteredReports().length / itemsPerPage))
                    )}
                    disabled={currentPage === Math.ceil(getFilteredReports().length / itemsPerPage)}
                    className='table-btn'
                >
                  Next
                </button>
              </div>

              {/* Other Expenses Table */}
              <div className="table-main-container" style={{ marginTop: '50px', position: 'relative' }}>
                <div className="table-main-header" style={{
                  position: 'absolute',
                  top: '-25px',
                  left: '0',
                  right: '0'
                }}>
                  <p className="table-header-text">Other Expenses Details</p>
                  <div className="table-header-actions">
                    <button
                        className="table-btn"
                        onClick={() => openOtherExpensesModal()}
                    >
                      <IoMdAdd style={{ marginRight: '5px' }} /> Add Expense
                    </button>
                    <button
                        className="table-btn"
                        onClick={() => {
                          const doc = new jsPDF({
                            orientation: 'landscape',
                            unit: 'mm',
                            format: 'a4'
                          });

                          // Title and header info
                          doc.setFont('helvetica', 'normal');
                          doc.setFontSize(16);
                          doc.text('Other Expenses Summary', 148.5, 15, { align: 'center' });
                          doc.setFontSize(10);
                          doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 25);
                          doc.text(`For: ${new Date(selectedYear, selectedMonth - 1, 1).toLocaleString('default', { month: 'long', year: 'numeric' })}`, 14, 30);
                          if (selectedVehicle !== 'all') {
                            doc.text(`Vehicle: ${selectedVehicle}`, 14, 35);
                          }

                          // Get filtered data
                          const filteredData = dailyReportsData
                              .filter(report =>
                                  report.otherExpenses &&
                                  report.otherExpenses.length > 0 &&
                                  new Date(report.date).getMonth() + 1 === selectedMonth &&
                                  new Date(report.date).getFullYear() === selectedYear &&
                                  (selectedVehicle === 'all' || report.vehicleNumber === selectedVehicle)
                              )
                              .flatMap(report =>
                                  report.otherExpenses
                                      .filter(expense =>
                                          (expense.amount && expense.amount > 0) &&
                                          (expense.description && expense.description.trim() !== '')
                                      )
                                      .map((expense, index) => [
                                        new Date(report.date).toLocaleDateString(),
                                        report.vehicleNumber,
                                        expense.description,
                                        formatCurrency(expense.amount),
                                        expense.note || 'N/A'
                                      ])
                              );

                          // Add table to PDF
                          autoTable(doc, {
                            startY: 40,
                            head: [['Date', 'Vehicle', 'Description', 'Amount', 'Note']],
                            body: filteredData,
                            theme: 'grid',
                            headStyles: {
                              fillColor: [41, 128, 185],
                              textColor: 255,
                              fontSize: 10,
                              fontStyle: 'bold'
                            },
                            styles: {
                              fontSize: 9,
                              cellPadding: 3,
                              overflow: 'linebreak'
                            },
                            columnStyles: {
                              0: { cellWidth: 20 },
                              1: { cellWidth: 20 },
                              2: { cellWidth: 50 },
                              3: { cellWidth: 25 },
                              4: { cellWidth: 50 }
                            },
                            margin: { left: 14 }
                          });

                          doc.save(`other-expenses-${selectedMonth}-${selectedYear}-${selectedVehicle === 'all' ? 'all' : selectedVehicle}.pdf`);
                        }}
                    >
                      Export PDF
                    </button>
                  </div>
                </div>

                <TableContainer style={{ marginTop: '50px' }}>
                  <Table variant='striped' colorScheme='gray' size='sm'>
                    <Thead>
                      <Tr>
                        <Th>Date</Th>
                        <Th>Vehicle</Th>
                        <Th>Description</Th>
                        <Th isNumeric>Amount</Th>
                        <Th>Note</Th>
                        {isAdmin && <Th>Actions</Th>}
                      </Tr>
                    </Thead>
                    <Tbody>
                      {dailyReportsData
                          .filter(report =>
                              report.otherExpenses &&
                              report.otherExpenses.length > 0 &&
                              new Date(report.date).getMonth() + 1 === selectedMonth &&
                              new Date(report.date).getFullYear() === selectedYear &&
                              (selectedVehicle === 'all' || report.vehicleNumber === selectedVehicle)
                          )
                          .flatMap(report =>
                              report.otherExpenses
                                  .filter(expense =>
                                      (expense.amount && expense.amount > 0) &&
                                      (expense.description && expense.description.trim() !== '')
                                  )
                                  .map((expense, index) => (
                                      <Tr key={`${report._id}-${index}`}>
                                        <Td>{new Date(report.date).toLocaleDateString()}</Td>
                                        <Td>{getVehicleNumber(report.vehicleNumber)}</Td>
                                        <Td>{expense.description}</Td>
                                        <Td isNumeric>{formatCurrency(expense.amount)}</Td>
                                        <Td>{expense.note || 'N/A'}</Td>
                                        {isAdmin && (
                                            <Td>
                                              <button
                                                  className='table-action-btn'
                                                  onClick={() => {
                                                    // Create a complete expense object with all required fields
                                                    const completeExpenseData = {
                                                      ...expense,
                                                      _id: expense._id,
                                                      description: expense.description,
                                                      amount: expense.amount,
                                                      date: report.date, // Get the date from the parent report
                                                      vehicleNumber: report.vehicleNumber, // Get the vehicle number from the parent report
                                                      note: expense.note || ''
                                                    };
                                                    openOtherExpensesModal(completeExpenseData);
                                                  }}
                                                  style={{ marginRight: '6px' }}
                                              >
                                                Edit
                                              </button>
                                              <button
                                                  className='table-action-btn table-delete-btn'
                                                  onClick={() => {
                                                    // Pass date and vehicleNumber as query parameters
                                                    const dateParam = new Date(report.date).toISOString().split('T')[0];
                                                    const vehicleParam = report.vehicleNumber;

                                                    handleDeleteOtherExpense(expense._id, dateParam, vehicleParam);
                                                  }}
                                              >
                                                Delete
                                              </button>
                                            </Td>
                                        )}
                                      </Tr>
                                  ))
                          )}
                      {dailyReportsData
                          .filter(report =>
                              report.otherExpenses &&
                              report.otherExpenses.some(expense =>
                                  (expense.amount && expense.amount > 0) &&
                                  (expense.description && expense.description.trim() !== '')
                              ) &&
                              new Date(report.date).getMonth() + 1 === selectedMonth &&
                              new Date(report.date).getFullYear() === selectedYear &&
                              (selectedVehicle === 'all' || report.vehicleNumber === selectedVehicle)
                          ).length === 0 && (
                          <Tr>
                            <Td colSpan={isAdmin ? 6 : 5} style={{ textAlign: 'center' }}>No valid other expenses found for the selected period</Td>
                          </Tr>
                      )}
                    </Tbody>
                  </Table>
                </TableContainer>
              </div>

              {/* Log Sheets Table */}
              <div className="table-main-container" style={{ marginTop: '70px', position: 'relative' }}>
                <div className="table-main-header" style={{
                  position: 'absolute',
                  top: '-25px',
                  left: '0',
                  right: '0'
                }}>
                  <p className="table-header-text">Log Sheets Details</p>
                  <div className="table-header-actions">
                    <button
                        className="table-btn"
                        onClick={() => openLogSheetsModal()}
                    >
                      <IoMdAdd style={{ marginRight: '5px' }} /> Add Log Sheet
                    </button>
                    <button
                        className="table-btn"
                        onClick={() => {
                          const doc = new jsPDF({
                            orientation: 'landscape',
                            unit: 'mm',
                            format: 'a4'
                          });

                          // Title and header info
                          doc.setFont('helvetica', 'normal');
                          doc.setFontSize(16);
                          doc.text('Log Sheets Summary', 148.5, 15, { align: 'center' });
                          doc.setFontSize(10);
                          doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 25);
                          doc.text(`For: ${new Date(selectedYear, selectedMonth - 1, 1).toLocaleString('default', { month: 'long', year: 'numeric' })}`, 14, 30);
                          if (selectedVehicle !== 'all') {
                            doc.text(`Vehicle: ${selectedVehicle}`, 14, 35);
                          }

                          // Get filtered data
                          const filteredData = dailyReportsData
                              .filter(report =>
                                  report.logsheets &&
                                  report.logsheets.length > 0 &&
                                  new Date(report.date).getMonth() + 1 === selectedMonth &&
                                  new Date(report.date).getFullYear() === selectedYear &&
                                  (selectedVehicle === 'all' || report.vehicleNumber === selectedVehicle)
                              )
                              .flatMap(report =>
                                  report.logsheets
                                      .filter(log =>
                                          (log.amount && log.amount > 0) &&
                                          (log.details && log.details.trim() !== '')
                                      )
                                      .map((log, index) => [
                                        new Date(report.date).toLocaleDateString(),
                                        report.vehicleNumber,
                                        log.details,
                                        formatCurrency(log.amount)
                                      ])
                              );

                          // Add table to PDF
                          autoTable(doc, {
                            startY: 40,
                            head: [['Date', 'Vehicle', 'Description', 'Amount']],
                            body: filteredData,
                            theme: 'grid',
                            headStyles: {
                              fillColor: [41, 128, 185],
                              textColor: 255,
                              fontSize: 10,
                              fontStyle: 'bold'
                            },
                            styles: {
                              fontSize: 9,
                              cellPadding: 3,
                              overflow: 'linebreak'
                            },
                            columnStyles: {
                              0: { cellWidth: 20 },
                              1: { cellWidth: 20 },
                              2: { cellWidth: 80 },
                              3: { cellWidth: 25 }
                            },
                            margin: { left: 14 }
                          });

                          doc.save(`log-sheets-${selectedMonth}-${selectedYear}-${selectedVehicle === 'all' ? 'all' : selectedVehicle}.pdf`);
                        }}
                    >
                      Export PDF
                    </button>
                  </div>
                </div>

                <TableContainer style={{ marginTop: '50px' }}>
                  <Table variant='striped' colorScheme='gray' size='sm'>
                    <Thead>
                      <Tr>
                        <Th>Date</Th>
                        <Th>Vehicle</Th>
                        <Th>Description</Th>
                        <Th isNumeric>Amount</Th>
                        {isAdmin && <Th>Actions</Th>}
                      </Tr>
                    </Thead>
                    <Tbody>
                      {dailyReportsData
                          .filter(report =>
                              report.logsheets &&
                              report.logsheets.length > 0 &&
                              new Date(report.date).getMonth() + 1 === selectedMonth &&
                              new Date(report.date).getFullYear() === selectedYear &&
                              (selectedVehicle === 'all' || report.vehicleNumber === selectedVehicle)
                          )
                          .flatMap(report =>
                              report.logsheets
                                  .filter(log =>
                                      (log.amount && log.amount > 0) &&
                                      (log.details && log.details.trim() !== '')
                                  )
                                  .map((log, index) => (
                                      <Tr key={`${report._id}-log-${index}`}>
                                        <Td>{new Date(report.date).toLocaleDateString()}</Td>
                                        <Td>{getVehicleNumber(report.vehicleNumber)}</Td>
                                        <Td>{log.details}</Td>
                                        <Td isNumeric>{formatCurrency(log.amount)}</Td>
                                        {isAdmin && (
                                            <Td>
                                              <button
                                                  className='table-action-btn'
                                                  onClick={() => {
                                                    // Create a proper log sheet object with all required fields
                                                    const logSheetData = {
                                                      ...log,
                                                      _id: log._id,
                                                      details: log.details,
                                                      amount: log.amount,
                                                      date: report.date, // Use the report date
                                                      vehicleNumber: report.vehicleNumber // Use the report vehicle number
                                                    };
                                                    openLogSheetsModal(logSheetData);
                                                  }}
                                                  style={{ marginRight: '6px' }}
                                              >
                                                Edit
                                              </button>
                                              <button
                                                  className='table-action-btn table-delete-btn'
                                                  onClick={() => {
                                                    // Pass date and vehicleNumber as query parameters
                                                    const dateParam = new Date(report.date).toISOString().split('T')[0];
                                                    const vehicleParam = report.vehicleNumber;

                                                    handleDeleteLogSheet(log._id, dateParam, vehicleParam);
                                                  }}
                                              >
                                                Delete
                                              </button>
                                            </Td>
                                        )}
                                      </Tr>
                                  ))
                          )}
                      {dailyReportsData
                          .filter(report =>
                              report.logsheets &&
                              report.logsheets.some(log =>
                                  (log.amount && log.amount > 0) &&
                                  (log.details && log.details.trim() !== '')
                              ) &&
                              new Date(report.date).getMonth() + 1 === selectedMonth &&
                              new Date(report.date).getFullYear() === selectedYear &&
                              (selectedVehicle === 'all' || report.vehicleNumber === selectedVehicle)
                          ).length === 0 && (
                          <Tr>
                            <Td colSpan={isAdmin ? 5 : 4} style={{ textAlign: 'center' }}>No valid log sheets found for the selected period</Td>
                          </Tr>
                      )}
                    </Tbody>
                  </Table>
                </TableContainer>
              </div>
            </TableContainer>
          </div>
        </div>
      </>
  );
}

export default DailyReports;
