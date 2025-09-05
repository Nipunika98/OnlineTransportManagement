import React, { useState, useEffect } from 'react';
import axios from 'axios';

function AddVehicleModal({ isOpen, onClose, editingVehicle }) {
  const [formData, setFormData] = useState({
    vehicleNumber: '',
    vehicleType: '',
    vehicleName: '',
    permitNo: '',
    permitExpireDate: '',
    licenseExpireDate: '',
    insuaranceExpireDate: '',
    gpsRenewalDate: '', // Added new field (optional)
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Populate form when editingVehicle changes (edit mode)
  useEffect(() => {
    if (editingVehicle) {
      setFormData({
        vehicleNumber: editingVehicle.vehicleNumber || '',
        vehicleType: editingVehicle.vehicleType || '',
        vehicleName: editingVehicle.vehicleName || '',
        permitNo: editingVehicle.permitNo || '',
        permitExpireDate: editingVehicle.permitExpireDate
            ? editingVehicle.permitExpireDate.split('T')[0]
            : '',
        licenseExpireDate: editingVehicle.licenseExpireDate
            ? editingVehicle.licenseExpireDate.split('T')[0]
            : '',
        insuaranceExpireDate: editingVehicle.insuaranceExpireDate
            ? editingVehicle.insuaranceExpireDate.split('T')[0]
            : '',
        gpsRenewalDate: editingVehicle.gpsRenewalDate // Added for the new field
            ? editingVehicle.gpsRenewalDate.split('T')[0]
            : '',
      });
    } else {
      // Reset form for add mode
      setFormData({
        vehicleNumber: '',
        vehicleType: '',
        vehicleName: '',
        permitNo: '',
        permitExpireDate: '',
        licenseExpireDate: '',
        insuaranceExpireDate: '',
        gpsRenewalDate: '', // Added for the new field
      });
    }
  }, [editingVehicle, isOpen]);

  if (!isOpen) return null; // Don't render if not open

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (editingVehicle) {
        // Edit vehicle (PUT)
        await axios.put(`/api/vehicle/${editingVehicle._id}`, formData);
      } else {
        // Add new vehicle (POST)
        await axios.post('/api/vehicle', formData);
      }
      onClose(); // Close modal after success
    } catch (err) {
      setError('Failed to save vehicle. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
      <div className="modal-overlay" style={styles.overlay}>
        <div className="modal-content" style={styles.modal}>
          <h2>{editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}</h2>
          <form onSubmit={handleSubmit} style={styles.form}>
            <label>
              Vehicle Number:
              <input
                  type="text"
                  name="vehicleNumber"
                  value={formData.vehicleNumber}
                  onChange={handleChange}
                  required
                  style={styles.input}
              />
            </label>

            <label>
              Vehicle Type:
              <select
                  name="vehicleType"
                  value={formData.vehicleType}
                  onChange={handleChange}
                  required
                  style={styles.input}
              >
                <option value="">Select Type</option>
                <option value="Bus">Bus</option>
                <option value="Lorry">Lorry</option>
                <option value="Cab">Cab</option>
              </select>
            </label>

            <label>
              Vehicle Name:
              <input
                  type="text"
                  name="vehicleName"
                  value={formData.vehicleName}
                  onChange={handleChange}
                  required
                  style={styles.input}
              />
            </label>

            <label>
              Permit No:
              <input
                  type="text"
                  name="permitNo"
                  value={formData.permitNo}
                  onChange={handleChange}
                  required
                  style={styles.input}
              />
            </label>

            <label>
              Permit Expiry Date:
              <input
                  type="date"
                  name="permitExpireDate"
                  value={formData.permitExpireDate}
                  onChange={handleChange}
                  required
                  style={styles.input}
              />
            </label>

            <label>
              License Expiry Date:
              <input
                  type="date"
                  name="licenseExpireDate"
                  value={formData.licenseExpireDate}
                  onChange={handleChange}
                  required
                  style={styles.input}
              />
            </label>

            <label>
              Insurance Expiry Date:
              <input
                  type="date"
                  name="insuaranceExpireDate"
                  value={formData.insuaranceExpireDate}
                  onChange={handleChange}
                  required
                  style={styles.input}
              />
            </label>

            {/* Added GPS Renewal Date field (optional) */}
            <label>
              GPS Renewal Date:
              <input
                  type="date"
                  name="gpsRenewalDate"
                  value={formData.gpsRenewalDate}
                  onChange={handleChange}
                  style={styles.input}
              />
            </label>

            {error && <p style={{ color: 'red' }}>{error}</p>}

            <div style={{ marginTop: 15 }}>
              <button type="submit" disabled={loading} style={styles.button}>
                {loading ? 'Saving...' : editingVehicle ? 'Update Vehicle' : 'Add Vehicle'}
              </button>
              <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  style={{ ...styles.button, marginLeft: 10, backgroundColor: '#ccc' }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
  );
}

// Inline styles remain the same
const styles = {
  overlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex', justifyContent: 'center', alignItems: 'center',
    zIndex: 9999,
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 20,
    width: '400px',
    maxWidth: '90%',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  input: {
    width: '100%',
    padding: 8,
    fontSize: 14,
    marginTop: 4,
    border: '1px solid #ccc',
    borderRadius: 4,
    outline: 'none',
    boxSizing: 'border-box',
  },
  button: {
    padding: '10px 15px',
    fontSize: 14,
    backgroundColor: '#3D3D3D',
    border: 'none',
    borderRadius: 4,
    color: 'white',
    cursor: 'pointer',
  },
};

export default AddVehicleModal;
