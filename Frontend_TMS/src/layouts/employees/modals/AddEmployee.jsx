import React, { useState, useEffect } from 'react';
import axios from 'axios';

function AddEmployeeModal({ isOpen, onClose, editingEmployee }) {
  const [formData, setFormData] = useState({
    employee_id: '',
    firstName: '',
    lastName: '',
    nickname: '',
    phone: '',
    nic: '',
    email: '',
    workType: '',
    startDate: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Populate form for editing mode or reset for adding
  useEffect(() => {
    if (editingEmployee) {
      setFormData({
        employee_id: editingEmployee.employee_id || '',
        firstName: editingEmployee.firstName || '',
        lastName: editingEmployee.lastName || '',
        nickname: editingEmployee.nickname || '',
        phone: editingEmployee.phone || '',
        nic: editingEmployee.nic || '',
        email: editingEmployee.email || '',
        workType: editingEmployee.workType || '',
        startDate: editingEmployee.startDate
            ? editingEmployee.startDate.split('T')[0]
            : '',
      });
    } else if (isOpen) {
      const generatedId = `EMP-${Date.now().toString().slice(-5)}`;
      setFormData({
        employee_id: generatedId,
        firstName: '',
        lastName: '',
        nickname: '',
        phone: '',
        nic: '',
        email: '',
        workType: '',
        startDate: '',
      });
    }
  }, [editingEmployee, isOpen]);

  if (!isOpen) return null;

  const token = localStorage.getItem('tm_token');
  const axiosInstance = axios.create({
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (editingEmployee) {
        await axiosInstance.put(`/api/employee/${editingEmployee._id}`, formData);
      } else {
        await axiosInstance.post('/api/employee', formData);
      }
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save employee. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
      <div style={styles.overlay}>
        <div style={styles.modal}>
          <div style={styles.modalHeader}>
            <h2 style={styles.modalTitle}>{editingEmployee ? 'Edit Employee' : 'Add Employee'}</h2>
            <button style={styles.closeButton} onClick={onClose} disabled={loading}>×</button>
          </div>

          <div style={styles.modalContent}>
            <form onSubmit={handleSubmit} style={styles.form}>
              <div style={styles.formFields}>
                <label style={styles.label}>
                  Employee ID:
                  <input
                      type="text"
                      name="employee_id"
                      value={formData.employee_id}
                      readOnly
                      style={styles.input}
                  />
                </label>

                <label style={styles.label}>
                  First Name:
                  <input
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      required
                      style={styles.input}
                  />
                </label>

                <label style={styles.label}>
                  Last Name:
                  <input
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      required
                      style={styles.input}
                  />
                </label>

                <label style={styles.label}>
                  Nickname:
                  <input
                      type="text"
                      name="nickname"
                      value={formData.nickname}
                      onChange={handleChange}
                      style={styles.input}
                  />
                </label>

                <label style={styles.label}>
                  Mobile Number:
                  <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      required
                      style={styles.input}
                  />
                </label>

                <label style={styles.label}>
                  NIC:
                  <input
                      type="text"
                      name="nic"
                      value={formData.nic}
                      onChange={handleChange}
                      required
                      style={styles.input}
                  />
                </label>

                <label style={styles.label}>
                  Email:
                  <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      style={styles.input}
                  />
                </label>

                <label style={styles.label}>
                  Work Type:
                  <select
                      name="workType"
                      value={formData.workType}
                      onChange={handleChange}
                      required
                      style={styles.input}
                  >
                    <option value="">Select Work Type</option>
                    <option value="Driver">Driver</option>
                    <option value="Conductor">Conductor</option>
                    <option value="Both">Both</option>
                  </select>
                </label>

                <label style={styles.label}>
                  Start Date:
                  <input
                      type="date"
                      name="startDate"
                      value={formData.startDate}
                      onChange={handleChange}
                      required
                      style={styles.input}
                  />
                </label>
              </div>

              {error && <p style={{ color: 'red', margin: '10px 0' }}>{error}</p>}

              <div style={styles.buttonContainer}>
                <button
                    type="submit"
                    disabled={loading}
                    style={styles.submitButton}
                >
                  {loading ? 'Saving...' : editingEmployee ? 'Update Employee' : 'Add Employee'}
                </button>
                <button
                    type="button"
                    onClick={onClose}
                    disabled={loading}
                    style={styles.cancelButton}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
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
    zIndex: 9999,
    padding: '20px 0',
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: 8,
    width: '90%',
    maxWidth: '500px',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
    overflow: 'hidden', // Prevent double scrollbar
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px 20px 0 20px',
    borderBottom: '1px solid #eee',
    paddingBottom: '15px',
    flexShrink: 0, // Prevent header from shrinking
  },
  modalTitle: {
    margin: 0,
    fontSize: '1.5rem',
    color: '#3D3D3D',
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '24px',
    cursor: 'pointer',
    color: '#999',
    padding: 0,
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContent: {
    overflow: 'hidden', // Remove overflow from content container
    padding: '0 20px',
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden', // Prevent form from causing scroll
  },
  formFields: {
    flex: 1,
    overflowY: 'auto', // Only this element should scroll
    padding: '15px 0',
    maxHeight: 'calc(90vh - 150px)',
  },
  label: {
    display: 'block',
    marginBottom: '15px',
    fontSize: '14px',
    color: '#333',
  },
  input: {
    width: '100%',
    padding: '10px',
    fontSize: 14,
    marginTop: '5px',
    border: '1px solid #ccc',
    borderRadius: 4,
    outline: 'none',
    boxSizing: 'border-box',
  },
  buttonContainer: {
    display: 'flex',
    justifyContent: 'flex-end',
    padding: '15px 0',
    gap: '10px',
    borderTop: '1px solid #eee',
    marginTop: '10px',
    flexShrink: 0, // Prevent buttons from shrinking
  },
  submitButton: {
    padding: '10px 20px',
    fontSize: 14,
    backgroundColor: '#3D3D3D',
    border: 'none',
    borderRadius: 4,
    color: 'white',
    cursor: 'pointer',
    minWidth: '140px',
  },
  cancelButton: {
    padding: '10px 20px',
    fontSize: 14,
    backgroundColor: '#e2e8f0',
    border: 'none',
    borderRadius: 4,
    color: '#2d3748',
    cursor: 'pointer',
    minWidth: '80px',
  },
};

export default AddEmployeeModal;
