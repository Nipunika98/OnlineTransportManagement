import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useToast } from '@chakra-ui/react';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
    minimumFractionDigits: 2,
  }).format(amount);
};

function AddExpensesModal({
                            isOpen,
                            onClose,
                            editingExpense,
                            vehicles,
                            onExpenseAdded,
                            availableBalance,
                            onExpenseDeducted
                          }) {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    serviceType: '',
    description: '',
    amount: '',
    vehicle: '',
    nextServiceDate: '',
    nextServiceKm: '',
    serviceRecords: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [customServiceType, setCustomServiceType] = useState('');
  const [vehicleBalances, setVehicleBalances] = useState({});
  const [isFetchingBalances, setIsFetchingBalances] = useState(false);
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

  useEffect(() => {
    if (editingExpense) {
      setFormData({
        date: editingExpense.date ? editingExpense.date.split('T')[0] : new Date().toISOString().split('T')[0],
        serviceType: editingExpense.serviceType || '',
        description: editingExpense.description || '',
        amount: editingExpense.amount || '',
        vehicle: editingExpense.vehicle || '',
        nextServiceDate: editingExpense.nextServiceDate ? editingExpense.nextServiceDate.split('T')[0] : '',
        nextServiceKm: editingExpense.nextServiceKm || '',
        serviceRecords: editingExpense.serviceRecords || '',
      });
    } else {
      setFormData({
        date: new Date().toISOString().split('T')[0],
        serviceType: '',
        description: '',
        amount: '',
        vehicle: '',
        nextServiceDate: '',
        nextServiceKm: '',
        serviceRecords: '',
      });
    }
    setError(null);
  }, [editingExpense, isOpen]);

  // Fetch vehicle balances when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchVehicleBalances();
    }
  }, [isOpen]);

  const fetchVehicleBalances = async () => {
    setIsFetchingBalances(true);
    try {
      const response = await axios.get('/api/daily-reports/vehicle-balances');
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
    } finally {
      setIsFetchingBalances(false);
    }
  };

  const addCustomServiceType = () => {
    if (customServiceType.trim()) {
      setFormData(prev => ({
        ...prev,
        serviceType: customServiceType
      }));
      setCustomServiceType('');
    }
  };

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (name === 'serviceType' && !value.includes('Engine Oil')) {
      setFormData(prev => ({
        ...prev,
        nextServiceDate: '',
        nextServiceKm: ''
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const amount = parseFloat(formData.amount);
    if (availableBalance !== undefined && amount > availableBalance) {
      setError(`Amount exceeds available balance of ${formatCurrency(availableBalance)}`);
      setLoading(false);
      return;
    }

    try {
      const payload = {
        ...formData,
        amount: amount,
        nextServiceKm: formData.nextServiceKm ? parseInt(formData.nextServiceKm) : null,
        nextServiceDate: formData.nextServiceDate || null
      };

      let response;
      if (editingExpense) {
        response = await axios.put(`/api/expenses/${editingExpense._id}`, payload);
        toast({
          title: 'Success',
          description: 'Service expense updated successfully',
          status: 'success',
          duration: 3000,
          isClosable: true,
        });
      } else {
        response = await axios.post('/api/expenses', payload);
        toast({
          title: 'Success',
          description: 'Service expense added successfully',
          status: 'success',
          duration: 3000,
          isClosable: true,
        });

        if (onExpenseDeducted) {
          onExpenseDeducted(amount);
        }
      }

      if (onExpenseAdded) {
        onExpenseAdded(response.data);
      }

      onClose();
    } catch (err) {
      console.error('Error saving expense:', err);
      setError(err.response?.data?.message || 'Failed to save expense. Please try again.');
      toast({
        title: 'Error',
        description: err.response?.data?.message || 'Failed to save expense',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
      <div className="modal-overlay" style={styles.overlay}>
        <div className="modal-content" style={styles.modal}>
          <div style={styles.header}>
            <h2 style={styles.title}>{editingExpense ? 'Edit Service Expense' : 'Add Service Expense'}</h2>
            <button onClick={onClose} style={styles.closeButton}>&times;</button>
          </div>

          {availableBalance !== undefined && (
              <div style={styles.balanceInfo}>
                <span style={styles.balanceLabel}>Available Balance:</span>
                <span style={styles.balanceAmount}>{formatCurrency(availableBalance)}</span>
              </div>
          )}

          {/* Vehicle Balances Table */}
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '16px', marginBottom: '10px', color: '#2d3748' }}>
              Vehicle Balances
            </h3>
            {isFetchingBalances ? (
                <p>Loading vehicle balances...</p>
            ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                  gap: '10px',
                  marginBottom: '20px'
                }}>
                  {vehicles.map(vehicle => (
                      <div key={vehicle._id} style={{
                        backgroundColor: '#f8f9fa',
                        padding: '10px',
                        borderRadius: '6px',
                        borderLeft: '4px solid #3182ce'
                      }}>
                        <div style={{ fontWeight: '600', marginBottom: '5px' }}>
                          {vehicle.vehicleNumber}
                        </div>
                        <div style={{ color: vehicleBalances[vehicle.vehicleNumber] >= 0 ? '#38a169' : '#e53e3e' }}>
                          {formatCurrency(vehicleBalances[vehicle.vehicleNumber] || 0)}
                        </div>
                      </div>
                  ))}
                </div>
            )}
          </div>

          <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.formGrid}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Date</label>
                <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleChange}
                    required
                    style={styles.input}
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Vehicle</label>
                <select
                    name="vehicle"
                    value={formData.vehicle}
                    onChange={handleChange}
                    required
                    style={styles.input}
                >
                  <option value="">Select Vehicle</option>
                  {vehicles.map((vehicle) => (
                      <option key={vehicle._id} value={vehicle.vehicleNumber}>
                        {vehicle.vehicleNumber} - {vehicle.vehicleName}
                      </option>
                  ))}
                </select>
                {formData.vehicle && vehicleBalances[formData.vehicle] !== undefined && (
                    <div style={{
                      fontSize: '12px',
                      color: '#4a5568',
                      marginTop: '5px'
                    }}>
                      Current balance: {formatCurrency(vehicleBalances[formData.vehicle])}
                    </div>
                )}
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Service Type</label>
                <select
                    name="serviceType"
                    value={formData.serviceType}
                    onChange={handleChange}
                    required
                    style={styles.input}
                >
                  <option value="">Select Service Type</option>
                  {serviceTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              {formData.serviceType === 'Other' && (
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
                          onClick={addCustomServiceType}
                          style={styles.secondaryButton}
                      >
                        Add Custom Type
                      </button>
                    </div>
                  </div>
              )}

              <div style={styles.formGroup}>
                <label style={styles.label}>Amount</label>
                <input
                    type="number"
                    name="amount"
                    value={formData.amount}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    required
                    style={styles.input}
                    placeholder="0.00"
                />
                {availableBalance !== undefined && (
                    <div style={styles.availableBalance}>
                      Max: {formatCurrency(availableBalance)}
                    </div>
                )}
                {formData.vehicle && vehicleBalances[formData.vehicle] !== undefined && (
                    <div style={{
                      fontSize: '12px',
                      color: formData.amount > vehicleBalances[formData.vehicle] ? '#e53e3e' : '#38a169',
                      marginTop: '5px'
                    }}>
                      Remaining after expense: {formatCurrency(vehicleBalances[formData.vehicle] - (parseFloat(formData.amount) || 0))}
                    </div>
                )}
              </div>

              {formData.serviceType.includes('Engine Oil') && (
                  <>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Next Service Date</label>
                      <input
                          type="date"
                          name="nextServiceDate"
                          value={formData.nextServiceDate}
                          onChange={handleChange}
                          style={styles.input}
                      />
                    </div>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Next Service KM</label>
                      <input
                          type="number"
                          name="nextServiceKm"
                          value={formData.nextServiceKm}
                          onChange={handleChange}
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
                    value={formData.description}
                    onChange={handleChange}
                    required
                    style={{ ...styles.input, minHeight: '80px' }}
                    placeholder="Detailed description of the service"
                />
              </div>

              <div style={{ ...styles.formGroup, gridColumn: '1 / -1' }}>
                <label style={styles.label}>Service Records</label>
                <textarea
                    name="serviceRecords"
                    value={formData.serviceRecords}
                    onChange={handleChange}
                    style={{ ...styles.input, minHeight: '100px' }}
                    placeholder="Detailed service records, parts replaced, etc."
                />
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
                  onClick={onClose}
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
                {loading ? 'Saving...' : editingExpense ? 'Update Service' : 'Add Service'}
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
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    paddingBottom: '10px',
    borderBottom: '1px solid #e2e8f0',
  },
  title: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#2d3748',
    margin: 0,
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '24px',
    cursor: 'pointer',
    color: '#718096',
    padding: '0 8px',
  },
  balanceInfo: {
    backgroundColor: '#f0f9ff',
    padding: '10px 15px',
    borderRadius: '6px',
    marginBottom: '20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    fontWeight: '500',
    color: '#2d3748',
  },
  balanceAmount: {
    fontWeight: '600',
    color: '#3182ce',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '16px',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    position: 'relative',
  },
  label: {
    fontSize: '14px',
    fontWeight: '500',
    color: '#4a5568',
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
  availableBalance: {
    position: 'absolute',
    right: '10px',
    bottom: '10px',
    fontSize: '12px',
    color: '#718096',
  },
  footer: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    marginTop: '20px',
    paddingTop: '16px',
    borderTop: '1px solid #e2e8f0',
  },
  primaryButton: {
    padding: '10px 20px',
    fontSize: '14px',
    fontWeight: '500',
    backgroundColor: '#3182ce',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    ':hover': {
      backgroundColor: '#2c5282',
    },
    ':disabled': {
      backgroundColor: '#a0aec0',
      cursor: 'not-allowed',
    },
  },
  secondaryButton: {
    padding: '10px 20px',
    fontSize: '14px',
    fontWeight: '500',
    backgroundColor: '#e2e8f0',
    color: '#4a5568',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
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
    marginTop: '10px',
  },
};

export default AddExpensesModal;
