import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useToast } from '@chakra-ui/react';

function AddDailyReportModal({ isOpen, onClose, editingReport, drivers, conductors, vehicles }) {
  const [formData, setFormData] = useState({
    date: '',
    vehicleNumber: '',
    upwayAmount: '',
    downwayAmount: '',
    expenses: '',
    dailyBalance: '',
    driverId: '',
    conductorId: '',
    specialNotes: '',
    fuelAmount: '',
    driverSalary: '',
    conductorSalary: '',
    food: '',
    logsheets: [{ details: '', amount: '' }],
    otherExpenses: [{ description: '', amount: '' }],
    repairs: [{
      serviceType: '',
      description: '',
      amount: '',
      nextServiceDate: '',
      nextServiceKm: '',
      serviceRecords: ''
    }]
  });

  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [customServiceType, setCustomServiceType] = useState('');
  const [vehicleBalances, setVehicleBalances] = useState({});
  const toast = useToast();

  const serviceTypes = [
    "Front Hub Grease",
    "Rear Left Hub Grease",
    "Rear Right Hub Grease",
    "Rear Both Hub Grease",
    "Engine Oil & Filter Replacement",
    "Fuel Filter Replacement",
    "Air Filter Replacement",
    "Brake Liner Replacement Front Left",
    "Brake Liner Replacement Front Right",
    "Brake Liner Replacement Rear Left",
    "Brake Liner Replacement Rear Right",
    "Tyre Replacement Front Left",
    "Tyre Replacement Front Right",
    "Tyre Replacement Rear Left",
    "Tyre Replacement Rear Right",
    "Other"
  ];

  const isAdmin = userRole === 'admin';
  const token = localStorage.getItem("tm_token");
  const axiosInstance = axios.create({
    headers: { Authorization: `Bearer ${token}` },
  });

  useEffect(() => {
    const role = localStorage.getItem('tm_role');
    setUserRole(role);
    if (isOpen && editingReport) {
      const logsheets = editingReport.logsheets
          ? Array.isArray(editingReport.logsheets)
              ? editingReport.logsheets
              : [{ details: editingReport.logsheetDetails || '', amount: editingReport.logsheetAmount || '' }]
          : [{ details: '', amount: '' }];

      const otherExpenses = editingReport.otherExpenses
          ? Array.isArray(editingReport.otherExpenses)
              ? editingReport.otherExpenses
              : [{ description: editingReport.otherExpenses.description || '', amount: editingReport.otherExpenses.amount || '' }]
          : [{ description: '', amount: '' }];

      const repairs = editingReport.repairs
          ? editingReport.repairs.map(repair => ({
            _id: repair._id,
            serviceType: repair.serviceType || '',
            description: repair.description || '',
            amount: repair.amount || '',
            nextServiceDate: repair.nextServiceDate ? repair.nextServiceDate.split('T')[0] : '',
            nextServiceKm: repair.nextServiceKm || '',
            serviceRecords: repair.serviceRecords || ''
          }))
          : [{
            serviceType: '',
            description: '',
            amount: '',
            nextServiceDate: '',
            nextServiceKm: '',
            serviceRecords: ''
          }];

      setFormData({
        date: editingReport.date ? editingReport.date.split('T')[0] : '',
        vehicleNumber: editingReport.vehicleNumber || '',
        upwayAmount: editingReport.upwayAmount || '',
        downwayAmount: editingReport.downwayAmount || '',
        expenses: editingReport.expenses || '',
        dailyBalance: editingReport.dailyBalance || '',
        driverId: editingReport.driverId?._id || editingReport.driverId || '',
        conductorId: editingReport.conductorId?._id || editingReport.conductorId || '',
        specialNotes: editingReport.specialNotes || '',
        fuelAmount: editingReport.fuelAmount || '',
        driverSalary: editingReport.driverSalary || '',
        conductorSalary: editingReport.conductorSalary || '',
        food: editingReport.food || '',
        logsheets: logsheets,
        otherExpenses: otherExpenses,
        repairs: repairs
      });
    } else if (isOpen) {
      resetForm();
    }
  }, [editingReport, isOpen]);

  useEffect(() => {
    if (formData.upwayAmount || formData.downwayAmount) {
      setFormData(prev => ({
        ...prev,
        dailyBalance: calculateDailyBalance()
      }));
    }
  }, [
    formData.upwayAmount,
    formData.downwayAmount,
    formData.fuelAmount,
    formData.driverSalary,
    formData.conductorSalary,
    formData.food,
    formData.logsheets,
    formData.otherExpenses,
    formData.repairs
  ]);

  useEffect(() => {
    if (isOpen) {
      fetchVehicleBalances();
    }
  }, [isOpen]);

  const fetchVehicleBalances = async () => {
    try {
      const response = await axiosInstance.get('/api/daily-reports/vehicle-balances');
      const balances = {};
      response.data.forEach(item => {
        balances[item.vehicleNumber] = item.totalBalance;
      });
      setVehicleBalances(balances);
    } catch (error) {
      console.error('Error fetching vehicle balances:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch vehicle balances',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const resetForm = () => {
    setFormData({
      date: '',
      vehicleNumber: '',
      upwayAmount: '',
      downwayAmount: '',
      expenses: '',
      dailyBalance: '',
      driverId: '',
      conductorId: '',
      specialNotes: '',
      fuelAmount: '',
      driverSalary: '',
      conductorSalary: '',
      food: '',
      logsheets: [{ details: '', amount: '' }],
      otherExpenses: [{ description: '', amount: '' }],
      repairs: [{
        serviceType: '',
        description: '',
        amount: '',
        nextServiceDate: '',
        nextServiceKm: '',
        serviceRecords: ''
      }]
    });
    setError(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'driverId' || name === 'conductorId') {
      const otherField = name === 'driverId' ? 'conductorId' : 'driverId';

      if (value === formData[otherField]) {
        setFormData(prev => ({
          ...prev,
          [name]: value,
          [otherField]: ''
        }));
        return;
      }
    }

    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleExpenseChange = (index, e) => {
    const { name, value } = e.target;
    const updatedExpenses = [...formData.otherExpenses];
    updatedExpenses[index][name] = value;
    setFormData(prev => ({ ...prev, otherExpenses: updatedExpenses }));
  };

  const handleLogsheetChange = (index, e) => {
    const { name, value } = e.target;
    const updatedLogsheets = [...formData.logsheets];
    updatedLogsheets[index][name] = value;
    setFormData(prev => ({ ...prev, logsheets: updatedLogsheets }));
  };

  const handleRepairChange = (index, e) => {
    const { name, value } = e.target;
    const updatedRepairs = [...formData.repairs];
    updatedRepairs[index][name] = value;

    if (name === 'serviceType' && !value.includes('Engine Oil')) {
      updatedRepairs[index].nextServiceDate = '';
      updatedRepairs[index].nextServiceKm = '';
    }

    setFormData(prev => ({ ...prev, repairs: updatedRepairs }));
  };

  const addExpenseField = () => {
    setFormData(prev => ({
      ...prev,
      otherExpenses: [...prev.otherExpenses, { description: '', amount: '' }]
    }));
  };

  const addLogsheetField = () => {
    setFormData(prev => ({
      ...prev,
      logsheets: [...prev.logsheets, { details: '', amount: '' }]
    }));
  };

  const addRepairField = () => {
    setFormData(prev => ({
      ...prev,
      repairs: [...prev.repairs, {
        serviceType: '',
        description: '',
        amount: '',
        nextServiceDate: '',
        nextServiceKm: '',
        serviceRecords: ''
      }]
    }));
  };

  const removeExpenseField = (index) => {
    if (formData.otherExpenses.length <= 1) return;
    const updatedExpenses = formData.otherExpenses.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, otherExpenses: updatedExpenses }));
  };

  const removeLogsheetField = (index) => {
    if (formData.logsheets.length <= 1) return;
    const updatedLogsheets = formData.logsheets.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, logsheets: updatedLogsheets }));
  };

  const removeRepairField = (index) => {
    if (formData.repairs.length <= 1) return;
    const updatedRepairs = formData.repairs.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, repairs: updatedRepairs }));
  };

  const calculateTotalExpenses = () => {
    const fuelAmount = parseFloat(formData.fuelAmount) || 0;
    const driverSalary = parseFloat(formData.driverSalary) || 0;
    const conductorSalary = parseFloat(formData.conductorSalary) || 0;
    const food = parseFloat(formData.food) || 0;


    return fuelAmount + driverSalary + conductorSalary + food ;
  };

  const calculateTotalMonthlyExpenses = () => {
    const logsheets = parseFloat(formData.logsheets) || 0;
    const otherExpenses = parseFloat(formData.otherExpenses) || 0;


    return otherExpenses + logsheets  ;
  };


  const calculateTotalRepairs = () => {

    const logsheetsTotal = formData.logsheets.reduce(
        (sum, logsheet) => sum + (parseFloat(logsheet.amount) || 0), 0);

    const otherExpensesTotal = formData.otherExpenses.reduce(
        (sum, expense) => sum + (parseFloat(expense.amount) || 0), 0);

    const repairsTotal = formData.repairs.reduce(
        (sum, repair) => sum + (parseFloat(repair.amount) || 0), 0);

    return logsheetsTotal + otherExpensesTotal + repairsTotal;
  };

  const calculateDailyBalance = () => {
    const upway = parseFloat(formData.upwayAmount) || 0;
    const downway = parseFloat(formData.downwayAmount) || 0;
    const totalExpenses = calculateTotalExpenses();

    return (upway + downway - totalExpenses).toFixed(2);
  };

  const addCustomServiceType = (index) => {
    if (customServiceType.trim()) {
      const updatedRepairs = [...formData.repairs];
      updatedRepairs[index].serviceType = customServiceType;
      setFormData(prev => ({ ...prev, repairs: updatedRepairs }));
      setCustomServiceType('');
    }
  };

  const saveExpensesSeparately = async (repairs) => {
    try {
      for (const repair of repairs) {
        if (repair.serviceType || repair.description || repair.amount) {
          const payload = {
            date: formData.date,
            serviceType: repair.serviceType,
            description: repair.description,
            amount: parseFloat(repair.amount) || 0,
            vehicle: formData.vehicleNumber,
            nextServiceDate: repair.nextServiceDate || null,
            nextServiceKm: repair.nextServiceKm ? parseInt(repair.nextServiceKm) : null,
            serviceRecords: repair.serviceRecords
          };

          if (repair._id) {
            await axiosInstance.put(`/api/expenses/${repair._id}`, payload);
          } else {
            await axiosInstance.post('/api/expenses', payload);
          }
        }
      }

      toast({
        title: 'Success',
        description: 'Service expenses saved successfully',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      console.error('Error saving expenses separately:', error);
      toast({
        title: 'Error',
        description: 'Failed to save service expenses',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      throw error;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const hasInvalidLogsheet = formData.logsheets.some(
          ls => (ls.amount && !ls.details) || (!ls.amount && ls.details)
      );

      if (hasInvalidLogsheet) {
        throw new Error("Please provide both details and amount for all logsheets");
      }

      const hasInvalidExpense = formData.otherExpenses.some(
          exp => (exp.amount && !exp.description) || (!exp.amount && exp.description)
      );

      if (hasInvalidExpense) {
        throw new Error("Please provide both description and amount for all expenses");
      }

      const hasInvalidRepair = formData.repairs.some(repair => {
        return (!repair.serviceType && (repair.description || repair.amount)) ||
            (!repair.description && repair.amount) ||
            (repair.amount && !repair.description);
      });

      if (hasInvalidRepair) {
        throw new Error("Please provide complete information for all repairs");
      }

      const selectedDriver = drivers.find(d => d._id === formData.driverId);
      const selectedConductor = conductors.find(c => c._id === formData.conductorId);

      const payload = {
        ...formData,
        expenses: calculateTotalRepairs(),
        dailyBalance: calculateDailyBalance(),
        driverName: selectedDriver ? `${selectedDriver.firstName} ${selectedDriver.lastName || ''}`.trim() : '',
        conductorName: selectedConductor ? `${selectedConductor.firstName} ${selectedConductor.lastName || ''}`.trim() : '',
        logsheets: formData.logsheets.filter(ls => ls.details || ls.amount),
        otherExpenses: formData.otherExpenses.filter(exp => exp.description || exp.amount),
        repairs: formData.repairs.map(repair => ({
          ...repair,
          amount: parseFloat(repair.amount) || 0,
          nextServiceKm: repair.nextServiceKm ? parseInt(repair.nextServiceKm) : null,
          nextServiceDate: repair.nextServiceDate || null
        })).filter(repair => repair.serviceType || repair.description || repair.amount)
      };

      let response;
      if (editingReport) {
        response = await axiosInstance.put(`/api/daily-report/${editingReport._id}`, payload);
      } else {
        response = await axiosInstance.post('/api/daily-report', payload);
      }

      if (formData.repairs.length > 0 && !editingReport) {
        await saveExpensesSeparately(formData.repairs);
      }

      toast({
        title: 'Success',
        description: editingReport ? 'Report updated successfully' : 'Report added successfully',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

      onClose();
      resetForm();
    } catch (err) {
      console.error('Error saving report:', err);
      setError(err.response?.data?.message || err.message || 'Failed to save report. Please try again.');
      toast({
        title: 'Error',
        description: err.response?.data?.message || err.message || 'Failed to save report',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  if (!isOpen) return null;

  return (
      <div style={styles.overlay}>
        <div style={styles.modal}>
          <h2>{editingReport ? 'Edit Daily Report' : 'Add Daily Report'}</h2>
          <form onSubmit={handleSubmit} style={styles.form}>

            {/* Basic Information Section */}
            <div style={styles.section}>
              <h4 style={styles.sectionTitle}>Basic Information</h4>
              <div style={styles.formGrid}>
                <label style={styles.label}>
                  Date:
                  <input
                      type="date"
                      name="date"
                      value={formData.date}
                      onChange={handleChange}
                      min={isAdmin ? null : today}
                      max={isAdmin ? null : today}
                      required
                      style={styles.input}
                  />
                </label>

                <label style={styles.label}>
                  Vehicle Number:
                  <select
                      name="vehicleNumber"
                      value={formData.vehicleNumber}
                      onChange={handleChange}
                      required
                      style={styles.input}
                  >
                    <option value="">Select vehicle</option>
                    {vehicles.map(v => (
                        <option key={v._id} value={v.vehicleNumber}>
                          {v.vehicleNumber}
                        </option>
                    ))}
                  </select>
                  {formData.vehicleNumber && vehicleBalances[formData.vehicleNumber] !== undefined && (
                      <div style={{ fontSize: '12px', color: '#4a5568', marginTop: '5px' }}>
                        Current balance: LKR {vehicleBalances[formData.vehicleNumber].toFixed(2)}
                      </div>
                  )}
                </label>

                <label style={styles.label}>
                  Driver:
                  <select
                      name="driverId"
                      value={formData.driverId}
                      onChange={handleChange}
                      // required
                      style={styles.input}
                  >
                    <option value="">Select driver</option>
                    {drivers.map(d => (
                        <option
                            key={d._id}
                            value={d._id}
                            disabled={d._id === formData.conductorId}
                        >
                          {d.firstName} {d.lastName || ''}
                        </option>
                    ))}
                  </select>
                </label>

                <label style={styles.label}>
                  Conductor:
                  <select
                      name="conductorId"
                      value={formData.conductorId}
                      onChange={handleChange}
                      // required
                      style={styles.input}
                  >
                    <option value="">Select conductor</option>
                    {conductors.map(c => (
                        <option
                            key={c._id}
                            value={c._id}
                            disabled={c._id === formData.driverId}
                        >
                          {c.firstName} {c.lastName || ''}
                        </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {/* Income Section */}
            <div style={styles.section}>
              <h4 style={styles.sectionTitle}>Income</h4>
              <div style={styles.formGrid}>
                <label style={styles.label}>
                  Upway Amount:
                  <span style={styles.currencyLabel}>  LKR</span>
                  <input
                      type="number"
                      name="upwayAmount"
                      value={formData.upwayAmount}
                      onChange={handleChange}
                      min="0"
                      step="0.01"
                      // required
                      style={styles.currencyInput}
                  />
                </label>

                <label style={styles.label}>
                  Downway Amount:
                  <span style={styles.currencyLabel}>  LKR</span>
                  <input
                      type="number"
                      name="downwayAmount"
                      value={formData.downwayAmount}
                      onChange={handleChange}
                      min="0"
                      step="0.01"
                      // required
                      style={styles.currencyInput}
                  />
                </label>
              </div>
            </div>

            {/* Expenses Section */}
            <div style={styles.section}>
              <h4 style={styles.sectionTitle}>Expenses</h4>
              <div style={styles.formGrid}>
                <label style={styles.label}>
                  Fuel Amount:
                  <span style={styles.currencyLabel}>  LKR</span>
                  <input
                      type="number"
                      name="fuelAmount"
                      value={formData.fuelAmount}
                      onChange={handleChange}
                      min="0"
                      step="0.01"
                      style={styles.currencyInput}
                  />
                </label>

                <label style={styles.label}>
                  Driver Salary:
                  <span style={styles.currencyLabel}>  LKR</span>
                  <input
                      type="number"
                      name="driverSalary"
                      value={formData.driverSalary}
                      onChange={handleChange}
                      min="0"
                      step="0.01"
                      style={styles.currencyInput}
                  />
                </label>

                <label style={styles.label}>
                  Conductor Salary:
                  <span style={styles.currencyLabel}>  LKR</span>
                  <input
                      type="number"
                      name="conductorSalary"
                      value={formData.conductorSalary}
                      onChange={handleChange}
                      min="0"
                      step="0.01"
                      style={styles.currencyInput}
                  />
                </label>

                <label style={styles.label}>
                  Food Expenses:
                  <span style={styles.currencyLabel}>  LKR</span>
                  <input
                      type="number"
                      name="food"
                      value={formData.food}
                      onChange={handleChange}
                      min="0"
                      step="0.01"
                      style={styles.currencyInput}
                  />
                </label>
              </div>
            </div>

            {/* Other Expenses Section */}
            <div style={styles.section}>
              <h4 style={styles.sectionTitle}>Other Expenses</h4>
              {formData.otherExpenses.map((expense, index) => (
                  <div key={index} style={styles.expenseRow}>
                    <input
                        type="text"
                        name="description"
                        placeholder="Description"
                        value={expense.description}
                        onChange={(e) => handleExpenseChange(index, e)}
                        style={{ ...styles.input, flex: 2, marginRight: 10 }}
                    />
                    <span style={styles.currencyLabel}>LKR</span>
                    <input
                        type="number"
                        name="amount"
                        placeholder="Amount"
                        value={expense.amount}
                        onChange={(e) => handleExpenseChange(index, e)}
                        min="0"
                        step="0.01"
                        style={{ ...styles.currencyInput, flex: 1 }}
                    />
                    {formData.otherExpenses.length > 1 && (
                        <button
                            type="button"
                            onClick={() => removeExpenseField(index)}
                            style={styles.removeButton}
                            disabled={formData.otherExpenses.length <= 1}
                        >
                          ×
                        </button>
                    )}
                  </div>
              ))}
              <button
                  type="button"
                  onClick={addExpenseField}
                  style={styles.addButton}
              >
                + Add Another Expense
              </button>
            </div>

            {/* Logsheets Section */}
            <div style={styles.section}>
              <h4 style={styles.sectionTitle}>Logsheets</h4>
              {formData.logsheets.map((logsheet, index) => (
                  <div key={index} style={styles.expenseRow}>
                    <select
                        name="details"
                        value={logsheet.details}
                        onChange={(e) => handleLogsheetChange(index, e)}
                        style={{ ...styles.input, flex: 2, marginRight: 10 }}
                    >
                      <option value="">Select location</option>
                      <option value="From Matara">From Matara</option>
                      <option value="From Monaragala">From Monaragala</option>
                    </select>
                    <span style={styles.currencyLabel}>LKR</span>
                    <input
                        type="number"
                        name="amount"
                        placeholder="Amount"
                        value={logsheet.amount}
                        onChange={(e) => handleLogsheetChange(index, e)}
                        min="0"
                        step="0.01"
                        style={{ ...styles.currencyInput, flex: 1 }}
                    />
                    {formData.logsheets.length > 1 && (
                        <button
                            type="button"
                            onClick={() => removeLogsheetField(index)}
                            style={styles.removeButton}
                            disabled={formData.logsheets.length <= 1}
                        >
                          ×
                        </button>
                    )}
                  </div>
              ))}
              <button
                  type="button"
                  onClick={addLogsheetField}
                  style={styles.addButton}
              >
                + Add Another Logsheet
              </button>
            </div>



            {/* Repairs/Service Section - Only shown when not editing */}
            {!editingReport && (
                <div style={styles.section}>
                  <h4 style={styles.sectionTitle}>Repairs/Service Expenses</h4>
                  {formData.repairs.map((repair, index) => (
                      <div key={index} style={styles.repairCard}>
                        <div style={styles.formGrid}>
                          <div style={styles.formGroup}>
                            <label style={styles.label}>Service Type</label>
                            <select
                                name="serviceType"
                                value={repair.serviceType}
                                onChange={(e) => handleRepairChange(index, e)}
                                required={!!repair.description || !!repair.amount}
                                style={styles.input}
                            >
                              <option value="">Select Service Type</option>
                              {serviceTypes.map(type => (
                                  <option key={type} value={type}>{type}</option>
                              ))}
                            </select>
                          </div>

                          {repair.serviceType === 'Other' && (
                              <div style={{ ...styles.formGroup, gridColumn: '1 / -1' }}>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                  <input
                                      type="text"
                                      value={customServiceType}
                                      onChange={(e) => setCustomServiceType(e.target.value)}
                                      placeholder="Enter custom service type"
                                      style={{ ...styles.input, flex: 1 }}
                                  />
                                  <button
                                      type="button"
                                      onClick={() => addCustomServiceType(index)}
                                      style={styles.secondaryButton}
                                  >
                                    Add Custom Type
                                  </button>
                                </div>
                              </div>
                          )}

                          <div style={styles.formGroup}>
                            <label style={styles.label}>Amount</label>
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                              <span style={styles.currencyLabel}>LKR</span>
                              <input
                                  type="number"
                                  name="amount"
                                  value={repair.amount}
                                  onChange={(e) => handleRepairChange(index, e)}
                                  min="0"
                                  step="0.01"
                                  required={!!repair.serviceType || !!repair.description}
                                  style={styles.currencyInput}
                                  placeholder="0.00"
                              />
                            </div>
                          </div>

                          {repair.serviceType.includes('Engine Oil') && (
                              <>
                                <div style={styles.formGroup}>
                                  <label style={styles.label}>Next Service Date</label>
                                  <input
                                      type="date"
                                      name="nextServiceDate"
                                      value={repair.nextServiceDate}
                                      onChange={(e) => handleRepairChange(index, e)}
                                      style={styles.input}
                                  />
                                </div>
                                <div style={styles.formGroup}>
                                  <label style={styles.label}>Next Service KM</label>
                                  <input
                                      type="number"
                                      name="nextServiceKm"
                                      value={repair.nextServiceKm}
                                      onChange={(e) => handleRepairChange(index, e)}
                                      min="0"
                                      style={styles.input}
                                      placeholder="Next service kilometers"
                                  />
                                </div>
                              </>
                          )}

                          <div style={{ ...styles.formGroup, gridColumn: '1 / -1' }}>
                            <label style={styles.label}>Description</label>
                            <textarea
                                name="description"
                                value={repair.description}
                                onChange={(e) => handleRepairChange(index, e)}
                                required={!!repair.serviceType || !!repair.amount}
                                style={{ ...styles.input, minHeight: '80px' }}
                                placeholder="Detailed description of the service"
                            />
                          </div>

                          <div style={{ ...styles.formGroup, gridColumn: '1 / -1' }}>
                            <label style={styles.label}>Service Records</label>
                            <textarea
                                name="serviceRecords"
                                value={repair.serviceRecords}
                                onChange={(e) => handleRepairChange(index, e)}
                                style={{ ...styles.input, minHeight: '100px' }}
                                placeholder="Detailed service records, parts replaced, etc."
                            />
                          </div>
                        </div>

                        {formData.repairs.length > 1 && (
                            <button
                                type="button"
                                onClick={() => removeRepairField(index)}
                                style={styles.removeButton}
                            >
                              Remove This Repair
                            </button>
                        )}
                      </div>
                  ))}
                  <button
                      type="button"
                      onClick={addRepairField}
                      style={styles.addButton}
                  >
                    + Add Another Repair/Service
                  </button>
                </div>
            )}

            {/* Summary Section */}
            <div style={styles.section}>
              <h4 style={styles.sectionTitle}>Summary</h4>
              <label style={styles.label}>
                Special Notes:
                <textarea
                    name="specialNotes"
                    value={formData.specialNotes}
                    onChange={handleChange}
                    style={{ ...styles.input, minHeight: '60px' }}
                    placeholder="Any special notes about this report"
                />
              </label>

              <div style={styles.summaryGrid}>
                <div style={styles.summaryItem}>
                  <strong>Total Income:</strong>
                  <span>LKR {(parseFloat(formData.upwayAmount || 0) + parseFloat(formData.downwayAmount || 0)).toFixed(2)}</span>
                </div>
                <div style={styles.summaryItem}>
                  <strong>Total Expenses:</strong>
                  <span>LKR {calculateTotalRepairs().toFixed(2)}</span>
                </div>
                <div style={styles.summaryItem}>
                  <strong>Daily Balance:</strong>
                  <span>LKR {calculateDailyBalance()}</span>
                </div>
              </div>
            </div>

            {error && (
                <div style={styles.errorMessage}>
                  {error}
                </div>
            )}

            <div style={styles.footer}>
              <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    onClose();
                  }}
                  disabled={loading}
                  style={styles.secondaryButton}
              >
                Cancel
              </button>
              <button
                  type="submit"
                  disabled={loading}
                  style={styles.primaryButton}
              >
                {loading ? 'Saving...' : editingReport ? 'Update Report' : 'Add Report'}
              </button>
            </div>
          </form>
        </div>
      </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '24px',
    width: '800px',
    maxWidth: '90vw',
    maxHeight: '90vh',
    overflowY: 'auto',
    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  section: {
    padding: '16px',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
  },
  sectionTitle: {
    margin: '0 0 16px 0',
    color: '#2b6cb0',
    fontSize: '18px',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '16px',
    marginBottom: '16px',
  },
  label: {
    fontSize: '14px',
    fontWeight: '500',
    color: '#4a5568',
    marginBottom: '8px',
    display: 'flex',
    flexDirection: 'column',
  },
  input: {
    padding: '10px 12px',
    fontSize: '14px',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    outline: 'none',
    transition: 'border-color 0.2s',
    ':focus': {
      borderColor: '#3182ce',
    },
  },
  currencyInput: {
    padding: '10px 12px',
    fontSize: '14px',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    outline: 'none',
    transition: 'border-color 0.2s',
    flex: 1,
    ':focus': {
      borderColor: '#3182ce',
    },
  },
  currencyLabel: {
    fontSize: '14px',
    fontWeight: '500',
    marginRight: '8px',
  },
  expenseRow: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '10px',
    gap: '10px',
  },
  repairCard: {
    padding: '16px',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    marginBottom: '16px',
    backgroundColor: '#f8fafc',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
  },
  addButton: {
    padding: '8px 16px',
    backgroundColor: '#e2e8f0',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    color: '#2d3748',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    ':hover': {
      backgroundColor: '#cbd5e0',
    },
  },
  removeButton: {
    padding: '8px 16px',
    backgroundColor: '#fed7d7',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    color: '#e53e3e',
    ':hover': {
      backgroundColor: '#feb2b2',
    },
  },
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '16px',
    marginTop: '16px',
  },
  summaryItem: {
    padding: '12px',
    backgroundColor: '#ebf8ff',
    borderRadius: '6px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    span: {
      fontSize: '18px',
      fontWeight: '600',
      color: '#3182ce',
    },
  },
  footer: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '16px',
    marginTop: '24px',
  },
  primaryButton: {
    padding: '10px 24px',
    backgroundColor: '#3182ce',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    ':hover': {
      backgroundColor: '#2c5282',
    },
    ':disabled': {
      backgroundColor: '#a0aec0',
      cursor: 'not-allowed',
    },
  },
  secondaryButton: {
    padding: '10px 24px',
    backgroundColor: '#e2e8f0',
    color: '#4a5568',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
    ':hover': {
      backgroundColor: '#cbd5e0',
    },
  },
  errorMessage: {
    padding: '12px',
    backgroundColor: '#fff5f5',
    color: '#e53e3e',
    borderRadius: '6px',
    fontSize: '14px',
  },
};

export default AddDailyReportModal;
