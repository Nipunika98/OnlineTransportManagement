import React, { useState, useEffect } from 'react'
import Navbar from '../../components/navbar/Navbar'
import Sidenav from '../../components/sidenav/Sidenav'
import "./vehicle.css"
import {
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  useToast
} from '@chakra-ui/react'
import { IoMdAdd } from "react-icons/io";

import totaltasks from '../../assets/tasks/totaltasks.png';
import totalprogress from '../../assets/tasks/totalprogress.png';
import totalpending from '../../assets/tasks/totalpending.png';
import totalcomplete from '../../assets/tasks/totalcomplete.png';
import { FcStatistics } from "react-icons/fc";
import AddVehicleModal from './modals/AddVehicle'; // For add & edit modal
import axios from 'axios'

function Vehicles() {
  const [isAddVehicleModalOpen, setIsAddVehicleModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null); // null or vehicle object for editing
  const [vehiclesData, setVehiclesData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [vehicleStats, setVehicleStats] = useState({
    totalVehicles: 0,
    buses: 0,
    lorries: 0,
    cabs: 0,
  });
  const [userRole, setUserRole] = useState(null);
  const toast = useToast();
  const isAdmin = userRole === 'admin';

  const openAddVehicleModal = () => {
    setEditingVehicle(null);  // Clear editing vehicle to open in add mode
    setIsAddVehicleModalOpen(true);
  };

  const openEditVehicleModal = (vehicle) => {
    setEditingVehicle(vehicle);  // Set vehicle to edit
    setIsAddVehicleModalOpen(true);
  };

  const closeAddVehicleModal = () => {
    setIsAddVehicleModalOpen(false);
    // Refresh vehicles and stats after modal closes
    fetchVehicles();
    // fetchVehicleStats();
  };

  const fetchVehicles = async () => {
    try {
      const response = await axios.get('/api/vehicles'); // plural endpoint
      setVehiclesData(response.data);
    } catch (error) {
      console.error('Error fetching vehicles:', error);
      toast({
        title: 'Error',
        description: 'Error fetching vehicles',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteVehicle = async (id) => {
    if (window.confirm('Are you sure you want to delete this vehicle?')) {
      try {
        await axios.delete(`/api/vehicle/${id}`);
        fetchVehicles();
      } catch (error) {
        console.error('Error deleting vehicle:', error);
      }
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const role = localStorage.getItem('tm_role');
        setUserRole(role);

        await Promise.all([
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

  // ✅ Reminder Notifications for Expiry
  useEffect(() => {
    if (vehiclesData.length > 0) {
      const today = new Date();
      const reminderThreshold = 7; // days before expiry to show reminder

      vehiclesData.forEach(vehicle => {
        const checkAndNotify = (dateString, type) => {
          if (!dateString) return;
          const expiryDate = new Date(dateString);
          const diffTime = expiryDate - today;
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

          if (diffDays > 0 && diffDays <= reminderThreshold) {
            toast({
              title: `${type} Expiring Soon`,
              description: `${vehicle.vehicleNumber} (${vehicle.vehicleName}) ${type} expires in ${diffDays} days.`,
              status: 'warning',
              position: 'top-right',
              duration: 5000,
              isClosable: true,
            });
          } else if (diffDays <= 0) {
            toast({
              title: `${type} Expired`,
              description: `${vehicle.vehicleNumber} (${vehicle.vehicleName}) ${type} has expired!`,
              status: 'error',
              position: 'top-right',
              duration: 5000,
              isClosable: true,
            });
          }
        };

        checkAndNotify(vehicle.permitExpireDate, 'Permit');
        checkAndNotify(vehicle.licenseExpireDate, 'License');
        checkAndNotify(vehicle.insuaranceExpireDate, 'Insurance');
        checkAndNotify(vehicle.gpsRenewalDate, 'GPS');
      });
    }
  }, [vehiclesData]);

  if (isLoading) {
    return (
        <div className='app-main-container'>
          <div className='app-main-left-container'><Sidenav /></div>
          <div className='app-main-right-container'>
            <Navbar />
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
              <p>Loading vehicle reports...</p>
            </div>
          </div>
        </div>
    );
  }

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString();
  };

  return (
      <>
        {/* Add key to force fresh modal state when editingVehicle changes */}
        <AddVehicleModal
            key={editingVehicle ? editingVehicle._id : 'new'}
            isOpen={isAddVehicleModalOpen}
            onClose={closeAddVehicleModal}
            editingVehicle={editingVehicle}  // pass vehicle for edit or null for add
        />
        <div className='app-main-container'>
          <div className='app-main-left-container'><Sidenav /></div>
          <div className='app-main-right-container'>
            <Navbar />

            <div className='table-main-header'>
              <p className='table-header-text'>Vehicles</p>
              {isAdmin && <button className='table-btn' onClick={openAddVehicleModal}><IoMdAdd />Add Vehicle</button>}
            </div>
            <TableContainer className='table-main-container'>
              <Table variant='striped' colorScheme='gray'>
                <Thead>
                  <Tr>
                    <Th>Vehicle No</Th>
                    <Th>Type</Th>
                    <Th>Name</Th>
                    <Th>Permit No</Th>
                    <Th>Permit Expiry</Th>
                    <Th>License Expiry</Th>
                    <Th>Insurance Expiry</Th>
                    <Th>GPS Renewal</Th> {/* Added new column */}
                    {isAdmin && <Th>Action</Th>}
                  </Tr>
                </Thead>
                <Tbody>
                  {vehiclesData.map((vehicle) => (
                      <Tr key={vehicle._id}>
                        <Td>{vehicle.vehicleNumber}</Td>
                        <Td>{vehicle.vehicleType}</Td>
                        <Td>{vehicle.vehicleName}</Td>
                        <Td>{vehicle.permitNo}</Td>
                        <Td>{formatDate(vehicle.permitExpireDate)}</Td>
                        <Td>{formatDate(vehicle.licenseExpireDate)}</Td>
                        <Td>{formatDate(vehicle.insuaranceExpireDate)}</Td>
                        <Td>{formatDate(vehicle.gpsRenewalDate)}</Td> {/* Added new column data */}
                        {isAdmin && (
                            <Td>
                              <button className='table-action-btn' onClick={() => openEditVehicleModal(vehicle)}>Edit</button>
                              <button
                                  className='table-action-btn table-delete-btn'
                                  onClick={() => handleDeleteVehicle(vehicle._id)}
                                  style={{ marginLeft: '8px', backgroundColor: '#e74c3c', color: 'white' }}
                              >
                                Delete
                              </button>
                            </Td>
                        )}
                      </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>
          </div>
        </div>
      </>
  );
}

export default Vehicles;
