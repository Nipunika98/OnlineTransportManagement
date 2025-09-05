import React, { useState, useEffect } from 'react';
import Sidenav from '../../components/sidenav/Sidenav';
import Navbar from '../../components/navbar/Navbar';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import axios from 'axios';
import { useToast, Select } from '@chakra-ui/react';
import "./dashboard.css";
import welcomeImg from '../../assets/dashboard/WelcomeImg.png';

const WelcomeImage = () => (
    <img
        src={welcomeImg}
        alt="Welcome"
        style={{
          width: 'auto',
          height: '200px',
          borderRadius: '8px',
          objectFit: 'cover',
        }}
    />
);

function Dashboard() {
  const [dailyReportsData, setDailyReportsData] = useState([]);
  const [expensesData, setExpensesData] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [financialData, setFinancialData] = useState([
    { name: 'Expenses', value: 0, color: '#FF6B6B' },
    { name: 'Revenue', value: 0, color: '#4ECDC4' }
  ]);
  const [isLoading, setIsLoading] = useState(true);
  const toast = useToast();
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [vehicleStats, setVehicleStats] = useState([]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const calculateFinancialData = () => {
    const filteredReports = dailyReportsData.filter(report => {
      const reportDate = new Date(report.date);
      return (
          (selectedVehicle === 'all' || report.vehicleNumber === selectedVehicle) &&
          reportDate.getMonth() + 1 === selectedMonth &&
          reportDate.getFullYear() === selectedYear
      );
    });

    const totalBalance = filteredReports.reduce((sum, report) => sum + (report.dailyBalance || 0), 0);
    const totalLogsheets = filteredReports.reduce((sum, report) => {
      return sum + (report.logsheets?.reduce((logSum, log) => logSum + (log.amount || 0), 0) || 0);
    }, 0);
    const totalOtherExpenses = filteredReports.reduce((sum, report) => {
      return sum + (report.otherExpenses?.reduce((expSum, exp) => expSum + (exp.amount || 0), 0) || 0);
    }, 0);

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

  const calculateVehicleStats = () => {
    const filteredReports = dailyReportsData.filter(report => {
      const reportDate = new Date(report.date);
      return (
          (selectedVehicle === 'all' || report.vehicleNumber === selectedVehicle) &&
          reportDate.getMonth() + 1 === selectedMonth &&
          reportDate.getFullYear() === selectedYear
      );
    });

    const vehicleMap = {};
    vehicles.forEach(vehicle => {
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

    filteredReports.forEach(report => {
      if (vehicleMap[report.vehicleNumber]) {
        vehicleMap[report.vehicleNumber].totalBalance += report.dailyBalance || 0;
        vehicleMap[report.vehicleNumber].totalFuel += report.fuelAmount || 0;
        vehicleMap[report.vehicleNumber].totalLogs += report.logsheetAmount || 0;
        vehicleMap[report.vehicleNumber].totalUpway += report.upwayAmount || 0;
        vehicleMap[report.vehicleNumber].totalDownway += report.downwayAmount || 0;
        vehicleMap[report.vehicleNumber].totalDriverSalary += report.driverSalary || 0;
        vehicleMap[report.vehicleNumber].totalConductorSalary += report.conductorSalary || 0;
        vehicleMap[report.vehicleNumber].totalFood += report.food || 0;

        const otherExpensesTotal = report.otherExpenses?.reduce((sum, exp) => sum + (exp.amount || 0), 0) || 0;
        vehicleMap[report.vehicleNumber].totalOtherExpenses += otherExpensesTotal;

        vehicleMap[report.vehicleNumber].reportCount += 1;
      }
    });

    expensesData.forEach(expense => {
      if (!expense || !expense.vehicle) return;

      const expenseDate = new Date(expense.date);
      if (
          vehicleMap[expense.vehicle] &&
          expenseDate.getMonth() + 1 === selectedMonth &&
          expenseDate.getFullYear() === selectedYear
      ) {
        vehicleMap[expense.vehicle].totalServiceExpenses += expense.amount || 0;
      }
    });

    Object.values(vehicleMap).forEach(vehicle => {
      vehicle.totalExpenses =
          vehicle.totalLogs +
          vehicle.totalOtherExpenses +
          vehicle.totalServiceExpenses;
    });

    return Object.values(vehicleMap);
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
    }
  };

  const fetchExpenses = async () => {
    try {
      const response = await axios.get('/api/expenses');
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

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        await Promise.all([
          fetchDailyReports(),
          fetchExpenses(),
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

  useEffect(() => {
    if (dailyReportsData.length > 0 && expensesData.length >= 0 && vehicles.length > 0) {
      setFinancialData(calculateFinancialData());
      setVehicleStats(calculateVehicleStats());
    }
  }, [dailyReportsData, expensesData, vehicles, selectedMonth, selectedYear, selectedVehicle]);

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      return (
          <div style={{
            backgroundColor: 'white',
            padding: '12px',
            border: '1px solid #E2E8F0',
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
            fontSize: '14px',
          }}>
            <p style={{ margin: '0 0 6px 0', fontWeight: '600', color: '#2D3748' }}>{data.name}</p>
            <p style={{ margin: '0 0 4px 0', fontWeight: '500', color: '#4A5568' }}>
              {formatCurrency(data.value)}
            </p>
            <p style={{ margin: '0', color: '#718096', fontSize: '13px' }}>
              {((data.value / (financialData[0].value + financialData[1].value)) * 100).toFixed(1)}%
            </p>
          </div>
      );
    }
    return null;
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

  const handleMonthChange = (month) => {
    setSelectedMonth(month);
  };

  const handleYearChange = (year) => {
    setSelectedYear(year);
  };

  const handleVehicleChange = (vehicle) => {
    setSelectedVehicle(vehicle);
  };

  if (isLoading) {
    return (
        <div className='app-main-container'>
          <div className='app-main-left-container'><Sidenav /></div>
          <div className='app-main-right-container'>
            <Navbar />
            <div className="loading-container">
              <p>Loading financial data...</p>
            </div>
          </div>
        </div>
    );
  }

  const netProfit = financialData[1].value - financialData[0].value;
  const totalIncome = financialData[1].value;
  const totalExpenses = financialData[0].value;

  return (
      <div className='app-main-container'>
        <div className='app-main-left-container'><Sidenav /></div>
        <div className='app-main-right-container'>
          <Navbar />

          <div className="dashboard-content">
            <div className="welcome-banner">
              <div className="welcome-text">
                <h1>Financial Dashboard</h1>
                <p>Track and analyze your company's financial performance with real-time data visualization.</p>
              </div>
              <div className="welcome-image">
                <WelcomeImage />
              </div>
            </div>

            <div className="dashboard-filters">
              <div className="filter-group">
                <label>Month:</label>
                <Select
                    value={selectedMonth}
                    onChange={(e) => handleMonthChange(parseInt(e.target.value))}
                    width="150px"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                      <option key={month} value={month}>
                        {new Date(2000, month - 1, 1).toLocaleString('default', { month: 'long' })}
                      </option>
                  ))}
                </Select>
              </div>

              <div className="filter-group">
                <label>Year:</label>
                <Select
                    value={selectedYear}
                    onChange={(e) => handleYearChange(parseInt(e.target.value))}
                    width="120px"
                >
                  {getAvailableYears().map(year => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                  ))}
                </Select>
              </div>

              <div className="filter-group">
                <label>Vehicle:</label>
                <Select
                    value={selectedVehicle}
                    onChange={(e) => handleVehicleChange(e.target.value)}
                    width="180px"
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

            <div className="financial-card">
              <div className="financial-header">
                <h2>Financial Overview - {new Date(selectedYear, selectedMonth - 1, 1).toLocaleString('default', { month: 'long', year: 'numeric' })}</h2>
                {selectedVehicle !== 'all' && <h3>Vehicle: {selectedVehicle}</h3>}
                <div className="legend-container">
                  <div className="legend-item">
                    <div className="legend-color" style={{ backgroundColor: '#4ECDC4' }}></div>
                    <span>Income</span>
                  </div>
                  <div className="legend-item">
                    <div className="legend-color" style={{ backgroundColor: '#FF6B6B' }}></div>
                    <span>Expenses</span>
                  </div>
                </div>
              </div>

              <div className="financial-content">
                <div className="pie-chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                          data={financialData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="value"
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      >
                        {financialData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="financial-metrics">
                  <div className="metric-card" style={{ backgroundColor: '#f0f9f0' }}>
                    <div className="metric-header">
                      <h3>Total Income</h3>
                      <div className="metric-icon">
                        <span style={{ color: '#4ECDC4' }}>↑</span>
                      </div>
                    </div>
                    <p className="metric-value positive">
                      {formatCurrency(totalIncome)}
                    </p>
                  </div>

                  <div className="metric-card" style={{ backgroundColor: '#fff0f0' }}>
                    <div className="metric-header">
                      <h3>Total Expenses</h3>
                      <div className="metric-icon">
                        <span style={{ color: '#FF6B6B' }}>↓</span>
                      </div>
                    </div>
                    <p className="metric-value negative">
                      {formatCurrency(totalExpenses)}
                    </p>
                  </div>

                  <div className="metric-card" style={{
                    backgroundColor: netProfit >= 0 ? '#f0f9f0' : '#fff0f0',
                    border: netProfit >= 0 ? '2px solid #4ECDC4' : '2px solid #FF6B6B'
                  }}>
                    <div className="metric-header">
                      <h3>Net Profit</h3>
                      <div className="metric-icon">
                      <span style={{ color: netProfit >= 0 ? '#4ECDC4' : '#FF6B6B' }}>
                        {netProfit >= 0 ? '↑' : '↓'}
                      </span>
                      </div>
                    </div>
                    <p className={`metric-value ${netProfit >= 0 ? 'positive' : 'negative'}`}>
                      {formatCurrency(Math.abs(netProfit))}
                    </p>
                    <p className="metric-label">
                      {netProfit >= 0 ? 'Profit' : 'Loss'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {selectedVehicle === 'all' && vehicleStats.length > 0 && (
                <div className="vehicle-breakdown">
                  <h2>Vehicle Breakdown</h2>
                  <div className="vehicle-grid">
                    {vehicleStats.map(vehicle => {
                      const netProfit = vehicle.totalBalance - vehicle.totalExpenses;

                      return (
                          <div key={vehicle.vehicleNumber} className="vehicle-card">
                            <h3>{vehicle.vehicleNumber}</h3>
                            <div className="vehicle-metrics">
                              <div className="vehicle-metric">
                                <span className="metric-label">Reports:</span>
                                <span className="metric-value">{vehicle.reportCount}</span>
                              </div>
                              <div className="vehicle-metric">
                                <span className="metric-label">Income:</span>
                                <span className="metric-value positive">
                            {formatCurrency(vehicle.totalUpway + vehicle.totalDownway)}
                          </span>
                              </div>
                              <div className="vehicle-metric">
                                <span className="metric-label">Balance:</span>
                                <span className="metric-value">
                            {formatCurrency(vehicle.totalBalance)}
                          </span>
                              </div>
                              <div className="vehicle-metric">
                                <span className="metric-label">Expenses:</span>
                                <span className="metric-value negative">
                            {formatCurrency(vehicle.totalExpenses)}
                          </span>
                              </div>
                              <div className="vehicle-metric">
                                <span className="metric-label">Net Profit:</span>
                                <span className={`metric-value ${netProfit >= 0 ? 'positive' : 'negative'}`}>
                            {formatCurrency(netProfit)}
                          </span>
                              </div>
                              <div className="vehicle-metric-details">
                                <div className="metric-detail">
                                  <span>Fuel:</span>
                                  <span>{formatCurrency(vehicle.totalFuel)}</span>
                                </div>
                                <div className="metric-detail">
                                  <span>Salaries:</span>
                                  <span>{formatCurrency(vehicle.totalDriverSalary + vehicle.totalConductorSalary)}</span>
                                </div>
                                <div className="metric-detail">
                                  <span>Food:</span>
                                  <span>{formatCurrency(vehicle.totalFood)}</span>
                                </div>
                                <div className="metric-detail">
                                  <span>Logs:</span>
                                  <span>{formatCurrency(vehicle.totalLogs)}</span>
                                </div>
                                <div className="metric-detail">
                                  <span>Other:</span>
                                  <span>{formatCurrency(vehicle.totalOtherExpenses)}</span>
                                </div>
                                <div className="metric-detail">
                                  <span>Service:</span>
                                  <span>{formatCurrency(vehicle.totalServiceExpenses)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                      );
                    })}
                  </div>
                </div>
            )}
          </div>
        </div>
      </div>
  );
}

export default Dashboard;
