import React, { useState, useEffect } from 'react';
import Navbar from '../../components/navbar/Navbar';
import Sidenav from '../../components/sidenav/Sidenav';
import "./expenses.css";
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
  Button,
  Alert,
  AlertIcon,
  Box
} from '@chakra-ui/react';
import { IoMdAdd } from "react-icons/io";
import { FcStatistics } from "react-icons/fc";
import AddExpensesModal from './modals/AddExpenses';
import axios from 'axios';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

function Expenses() {
  const [isAddExpensesModalOpen, setIsAddExpensesModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [expensesData, setExpensesData] = useState([]);
  const [dailyReportsData, setDailyReportsData] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [userRole, setUserRole] = useState(null);
  const toast = useToast();
  const isAdmin = userRole === 'admin';
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [monthlyBalances, setMonthlyBalances] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  // Calculate monthly balances from daily reports
  const calculateMonthlyBalances = () => {
    const balances = {};

    dailyReportsData.forEach(report => {
      const reportDate = new Date(report.date);
      const monthYear = `${reportDate.getMonth() + 1}-${reportDate.getFullYear()}`;
      const vehicle = report.vehicleNumber;

      if (!balances[monthYear]) {
        balances[monthYear] = {};
      }

      if (!balances[monthYear][vehicle]) {
        balances[monthYear][vehicle] = {
          totalBalance: 0,
          totalExpenses: 0
        };
      }

      balances[monthYear][vehicle].totalBalance += report.dailyBalance || 0;
      balances[monthYear][vehicle].totalExpenses += report.expenses || 0;
    });

    return balances;
  };

  // Process monthly expenses (remove expenses and add to balance)
  const processMonthlyExpenses = async () => {
    if (!window.confirm('Are you sure you want to process monthly expenses? This will remove all expenses for the selected month and add them to the monthly balance.')) return;

    setIsProcessing(true);
    try {
      const response = await axios.post('/api/expenses/process-monthly', {
        month: selectedMonth,
        year: selectedYear
      });

      toast({
        title: 'Success',
        description: response.data.message,
        status: 'success',
        duration: 5000,
        isClosable: true,
      });

      fetchExpenses();
      fetchDailyReports();
    } catch (error) {
      console.error('Error processing monthly expenses:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to process monthly expenses',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getFilteredExpenses = () => {
    return expensesData.filter(expense => {
      const expenseDate = new Date(expense.date);
      return (
          (selectedVehicle === 'all' || expense.vehicle === selectedVehicle) &&
          expenseDate.getMonth() + 1 === selectedMonth &&
          expenseDate.getFullYear() === selectedYear
      );
    });
  };

  const getCurrentExpenses = () => {
    const filteredExpenses = getFilteredExpenses();
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    return filteredExpenses.slice(indexOfFirstItem, indexOfLastItem);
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
    if (expensesData.length === 0) return [selectedYear];

    const years = [];
    const dates = expensesData.map(e => new Date(e.date).getTime());
    const earliestYear = new Date(Math.min(...dates)).getFullYear();
    const currentYear = new Date().getFullYear();

    for (let year = earliestYear; year <= currentYear; year++) {
      years.push(year);
    }

    return years;
  };

  const calculateExpenseStats = () => {
    const filteredExpenses = getFilteredExpenses();

    const totalExpenses = filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0);

    const serviceTypes = {};
    filteredExpenses.forEach(expense => {
      const type = expense.serviceType || 'Other';
      serviceTypes[type] = (serviceTypes[type] || 0) + expense.amount;
    });

    const pieChartData = Object.keys(serviceTypes).map((type, index) => ({
      name: type,
      value: serviceTypes[type],
      color: ['#FF6B6B', '#4ECDC4', '#FFD166', '#06D6A0', '#118AB2'][index % 5]
    }));

    return {
      totalExpenses,
      pieChartData,
      serviceTypes
    };
  };

  const calculateVehicleStats = () => {
    const vehicleMap = {};

    vehicles.forEach(vehicle => {
      vehicleMap[vehicle.vehicleNumber] = {
        vehicleNumber: vehicle.vehicleNumber,
        totalExpenses: 0,
        serviceCount: 0,
        serviceTypes: {}
      };
    });

    expensesData.forEach(expense => {
      if (vehicleMap[expense.vehicle]) {
        vehicleMap[expense.vehicle].totalExpenses += expense.amount || 0;
        vehicleMap[expense.vehicle].serviceCount += 1;

        const serviceType = expense.serviceType || 'Other';
        vehicleMap[expense.vehicle].serviceTypes[serviceType] =
            (vehicleMap[expense.vehicle].serviceTypes[serviceType] || 0) + (expense.amount || 0);
      }
    });

    return Object.values(vehicleMap);
  };

  const { totalExpenses, pieChartData } = calculateExpenseStats();
  const vehicleStats = calculateVehicleStats();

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
              {((data.value / totalExpenses) * 100).toFixed(1)}%
            </p>
          </div>
      );
    }
    return null;
  };

  const openAddExpenseModal = () => {
    setEditingExpense(null);
    setIsAddExpensesModalOpen(true);
  };

  const openEditExpenseModal = (expense) => {
    setEditingExpense(expense);
    setIsAddExpensesModalOpen(true);
  };

  const closeAddExpenseModal = () => {
    setIsAddExpensesModalOpen(false);
    fetchExpenses();
  };

  const fetchExpenses = async () => {
    try {
      const response = await axios.get('/api/expenses');
      setExpensesData(response.data?.data || []);
    } catch (error) {
      console.error('Error fetching expenses:', error);
      toast({
        title: 'Error',
        description: 'Error fetching expenses data',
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
      setMonthlyBalances(calculateMonthlyBalances());
    } catch (error) {
      console.error('Error fetching daily reports:', error);
    }
  };

  const fetchVehicles = async () => {
    try {
      const response = await axios.get('/api/vehicles');
      setVehicles(response.data || []);
    } catch (error) {
      console.error('Error fetching vehicles:', error);
    }
  };

  const handleDeleteExpense = async (id) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return;

    try {
      await axios.delete(`/api/expenses/${id}`);
      fetchExpenses();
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

  const handleExportPDF = () => {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm'
    });

    doc.setFontSize(12);
    doc.text('Service Expenses Summary', 14, 10);
    doc.setFontSize(8);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 16);
    doc.text(`For: ${new Date(selectedYear, selectedMonth - 1, 1).toLocaleString('default', { month: 'long', year: 'numeric' })}`, 14, 22);

    if (selectedVehicle !== 'all') {
      doc.text(`Vehicle: ${selectedVehicle}`, 14, 28);
    }

    // Add monthly balance information if available
    const monthYearKey = `${selectedMonth}-${selectedYear}`;
    if (monthlyBalances[monthYearKey] && monthlyBalances[monthYearKey][selectedVehicle]) {
      const balance = monthlyBalances[monthYearKey][selectedVehicle];
      doc.text(`Monthly Balance: ${formatCurrency(balance.totalBalance)}`, 14, 34);
      doc.text(`Monthly Expenses: ${formatCurrency(balance.totalExpenses)}`, 14, 40);
    }

    autoTable(doc, {
      head: [[
        'Date', 'Vehicle', 'Service Type', 'Description',
        'Amount', 'Next Service Date', 'Next Service KM'
      ]],
      body: getFilteredExpenses().map(expense => [
        new Date(expense.date).toLocaleDateString(),
        expense.vehicle || 'N/A',
        expense.serviceType || 'Other',
        expense.description,
        formatCurrency(expense.amount),
        expense.nextServiceDate ? new Date(expense.nextServiceDate).toLocaleDateString() : 'N/A',
        expense.nextServiceKm || 'N/A'
      ]),
      startY: 45,
      styles: {
        fontSize: 7,
        cellPadding: 2,
        overflow: 'linebreak',
        halign: 'center'
      },
      margin: { horizontal: 5 },
      tableWidth: 'auto',
      columnStyles: {
        0: { cellWidth: 15 },
        1: { cellWidth: 15 },
        2: { cellWidth: 20 },
        3: { cellWidth: 30 },
        4: { cellWidth: 15 },
        5: { cellWidth: 20 },
        6: { cellWidth: 15 }
      },
      headStyles: {
        fillColor: [41, 128, 185],
        textColor: 255,
        fontSize: 7,
        halign: 'center'
      }
    });

    doc.save(`service-expenses-${selectedMonth}-${selectedYear}-${selectedVehicle === 'all' ? 'all' : selectedVehicle}.pdf`);
  };

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const role = localStorage.getItem('tm_role');
        setUserRole(role);

        await Promise.all([
          fetchExpenses(),
          fetchDailyReports(),
          fetchVehicles()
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
              <p>Loading expenses...</p>
            </div>
          </div>
        </div>
    );
  }

  // Check if current month is selected and it's the end of the month
  const currentDate = new Date();
  const isCurrentMonth = selectedMonth === currentDate.getMonth() + 1 && selectedYear === currentDate.getFullYear();
  const isEndOfMonth = currentDate.getDate() >= 28; // Approximate check for end of month
  const monthYearKey = `${selectedMonth}-${selectedYear}`;
  const currentVehicleBalance = selectedVehicle !== 'all' && monthlyBalances[monthYearKey] ?
      monthlyBalances[monthYearKey][selectedVehicle] : null;

  return (
      <>
        <AddExpensesModal
            key={editingExpense ? editingExpense._id : 'new'}
            isOpen={isAddExpensesModalOpen}
            onClose={closeAddExpenseModal}
            editingExpense={editingExpense}
            vehicles={vehicles}
        />
        <div className='app-main-container'>
          <div className='app-main-left-container'><Sidenav /></div>
          <div className='app-main-right-container'>
            <Navbar />

            {/* Monthly Balance Information */}
            {currentVehicleBalance && (
                <Box mb={4}>
                  <Alert status="info" borderRadius="md">
                    <AlertIcon />
                    Monthly Balance for {selectedVehicle}: {formatCurrency(currentVehicleBalance.totalBalance)} |
                    Monthly Expenses: {formatCurrency(currentVehicleBalance.totalExpenses)}
                    {isAdmin && isCurrentMonth && isEndOfMonth && (
                        <Button
                            ml={4}
                            colorScheme="blue"
                            size="sm"
                            onClick={processMonthlyExpenses}
                            isLoading={isProcessing}
                        >
                          Process Monthly Expenses
                        </Button>
                    )}
                  </Alert>
                </Box>
            )}

            {/* Financial Analysis Section */}
            <div className='task-status-card-container' style={{ marginTop: '20px' }}>
              <div className='add-task-inner-div'>
                <FcStatistics className='task-stats' />
                <p className='todo-text'>Service Expenses Analysis</p>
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
                <div style={{ width: '400px', height: '300px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                          data={pieChartData}
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}
                      >
                        {pieChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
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
                    backgroundColor: '#f8f9fa',
                    border: '2px solid #e9ecef',
                    borderRadius: '8px',
                    textAlign: 'center'
                  }}>
                    <h3 style={{ margin: '0 0 5px 0', fontSize: '16px', color: '#333' }}>Total Expenses</h3>
                    <p style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', color: '#333' }}>
                      {formatCurrency(totalExpenses)}
                    </p>
                  </div>

                  {pieChartData.map((data, index) => (
                      <div key={index} style={{
                        padding: '15px',
                        backgroundColor: data.color,
                        color: 'white',
                        borderRadius: '8px',
                        textAlign: 'center'
                      }}>
                        <h3 style={{ margin: '0 0 5px 0', fontSize: '16px' }}>{data.name}</h3>
                        <p style={{ margin: 0, fontSize: '20px', fontWeight: 'bold' }}>
                          {formatCurrency(data.value)}
                        </p>
                      </div>
                  ))}
                </div>
              </div>

              {/* Vehicle-wise Summary Table */}
              {selectedVehicle === 'all' && (
                  <div style={{ marginTop: '20px' }}>
                    <h3 style={{ marginBottom: '10px', padding: '10px', backgroundColor: '#f8f9fa' }}>
                      Vehicle-wise Service Summary
                    </h3>
                    <TableContainer>
                      <Table variant='striped' colorScheme='gray' size='sm'>
                        <Thead>
                          <Tr>
                            <Th>Vehicle</Th>
                            <Th isNumeric>Services</Th>
                            <Th isNumeric>Total Expenses</Th>
                            {Object.keys(calculateExpenseStats().serviceTypes).map(type => (
                                <Th key={type} isNumeric>{type}</Th>
                            ))}
                          </Tr>
                        </Thead>
                        <Tbody>
                          {vehicleStats.map(vehicle => (
                              <Tr key={vehicle.vehicleNumber}>
                                <Td>{vehicle.vehicleNumber}</Td>
                                <Td isNumeric>{vehicle.serviceCount}</Td>
                                <Td isNumeric>{formatCurrency(vehicle.totalExpenses)}</Td>
                                {Object.keys(calculateExpenseStats().serviceTypes).map(type => (
                                    <Td key={type} isNumeric>
                                      {formatCurrency(vehicle.serviceTypes[type] || 0)}
                                    </Td>
                                ))}
                              </Tr>
                          ))}
                        </Tbody>
                      </Table>
                    </TableContainer>
                  </div>
              )}
            </div>

            {/* Expenses Table */}
            <div className='table-main-header'>
              <p className='table-header-text'>Service Expenses</p>
              <div className='table-header-actions'>
                <button className='table-btn' onClick={handleExportPDF}>Export PDF</button>

                    <button className='table-btn' onClick={openAddExpenseModal}>
                      <IoMdAdd style={{ marginRight: '5px' }} /> Add Service
                    </button>

              </div>
            </div>

            <TableContainer className='table-main-container'>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginBottom:'40px',
                marginLeft:'15px'
              }}>
              <span style={{
                fontSize: '14px',
                fontWeight: '600',
                color: '#2d3748',
                marginRight: '8px'
              }}>
                Filter Expenses:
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
                <button
                    onClick={() => {
                      setSelectedMonth(new Date().getMonth() + 1);
                      setSelectedYear(new Date().getFullYear());
                      setSelectedVehicle('all');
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
              <Table variant='striped' colorScheme='gray' size='sm'>
                <Thead>
                  <Tr>
                    <Th>Date</Th>
                    <Th>Vehicle</Th>
                    <Th>Service Type</Th>
                    <Th>Description</Th>
                    <Th>Amount</Th>
                    <Th>Next Service</Th>
                    {isAdmin && <Th>Actions</Th>}
                  </Tr>
                </Thead>
                <Tbody>
                  {getCurrentExpenses().map((expense) => (
                      <Tr key={expense._id}>
                        <Td>{new Date(expense.date).toLocaleDateString()}</Td>
                        <Td>{expense.vehicle || 'N/A'}</Td>
                        <Td>{expense.serviceType || 'Other'}</Td>
                        <Td>{expense.description}</Td>
                        <Td>{formatCurrency(expense.amount)}</Td>
                        <Td>
                          {expense.nextServiceDate && (
                              <>
                                {new Date(expense.nextServiceDate).toLocaleDateString()}
                                {expense.nextServiceKm && ` (${expense.nextServiceKm} km)`}
                              </>
                          )}
                        </Td>
                        {isAdmin && (
                            <Td>
                              <button
                                  className='table-action-btn'
                                  onClick={() => openEditExpenseModal(expense)}
                                  style={{ marginRight: '6px' }}
                              >
                                Edit
                              </button>
                              <button
                                  className='table-action-btn table-delete-btn'
                                  onClick={() => handleDeleteExpense(expense._id)}
                              >
                                Delete
                              </button>
                            </Td>
                        )}
                      </Tr>
                  ))}
                </Tbody>
              </Table>

              {/* Pagination */}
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
                Page {currentPage} of {Math.ceil(getFilteredExpenses().length / itemsPerPage) || 1}
              </span>
                <button
                    onClick={() => setCurrentPage(prev =>
                        Math.min(prev + 1, Math.ceil(getFilteredExpenses().length / itemsPerPage))
                    )}
                    disabled={currentPage === Math.ceil(getFilteredExpenses().length / itemsPerPage)}
                    className='table-btn'
                >
                  Next
                </button>
              </div>
            </TableContainer>
          </div>
        </div>
      </>
  );
}

export default Expenses;
