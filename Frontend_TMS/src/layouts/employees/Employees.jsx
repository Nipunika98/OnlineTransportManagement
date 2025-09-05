import React, { useState, useEffect } from 'react'
import Navbar from '../../components/navbar/Navbar'
import Sidenav from '../../components/sidenav/Sidenav'
import "./employees.css"
import {
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Button,
  Stack,
  useMediaQuery,
} from '@chakra-ui/react'
import { IoMdAdd } from "react-icons/io";
import AddEmployeeModal from './modals/AddEmployee';
import axios from 'axios';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

function Employees() {
  const [isAddEmployeeModalOpen, setIsAddEmployeeModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [employeesData, setEmployeesData] = useState([]);
  const [userRole, setUserRole] = useState(null);
  const [isMobile] = useMediaQuery("(max-width: 768px)");
  const isAdmin = userRole === 'admin';

  const openAddEmployeeModal = () => {
    setEditingEmployee(null);
    setIsAddEmployeeModalOpen(true);
  };

  const openEditEmployeeModal = (employee) => {
    setEditingEmployee(employee);
    setIsAddEmployeeModalOpen(true);
  };

  const closeAddEmployeeModal = () => {
    setIsAddEmployeeModalOpen(false);
    fetchEmployees();
  };

  const fetchEmployees = async () => {
    try {
      const response = await axios.get('/api/employees');
      setEmployeesData(response.data);
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const handleDeleteEmployee = async (id) => {
    if (window.confirm('Are you sure you want to delete this employee?')) {
      try {
        await axios.delete(`/api/employee/${id}`);
        fetchEmployees();
      } catch (error) {
        console.error('Error deleting employee:', error);
      }
    }
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text("Employees Report", 14, 15);
    const tableColumn = ["ID", "Name", "Nickname", "Phone", "NIC", "Email", "Work Type", "Start Date"];
    const tableRows = [];

    employeesData.forEach(emp => {
      const empData = [
        emp.employee_id,
        `${emp.firstName} ${emp.lastName}`,
        emp.nickname || '-', // Add nickname to PDF export
        emp.phone,
        emp.nic,
        emp.email,
        emp.workType,
        emp.startDate ? new Date(emp.startDate).toLocaleDateString() : '-'
      ];
      tableRows.push(empData);
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 20,
    });

    doc.save("employees_report.pdf");
  };

  useEffect(() => {
    fetchEmployees();

    // Set role from localStorage
    const role = localStorage.getItem('tm_role');
    setUserRole(role);
  }, []);

  return (
      <>
        {isAdmin && (
            <AddEmployeeModal
                key={editingEmployee ? editingEmployee._id : 'new'}
                isOpen={isAddEmployeeModalOpen}
                onClose={closeAddEmployeeModal}
                editingEmployee={editingEmployee}
            />
        )}
        <div className='app-main-container'>
          <div className='app-main-left-container'><Sidenav /></div>
          <div className='app-main-right-container'>
            <Navbar />

            <Stack direction={isMobile ? 'column' : 'row'} justify='space-between' align='center' className='table-main-header'>
              <p className='table-header-text'>Employees</p>
              <Stack direction='row' spacing={4}>
                {isAdmin && (
                    <Button className='table-btn' leftIcon={<IoMdAdd />} onClick={openAddEmployeeModal}>
                      Add Employee
                    </Button>
                )}
                <Button className='table-btn' onClick={exportPDF}>
                  Export PDF
                </Button>
              </Stack>
            </Stack>

            <TableContainer className='table-main-container' mt={4}>
              <Table variant='striped' colorScheme='gray' size={isMobile ? 'sm' : 'md'}>
                <Thead>
                  <Tr>
                    <Th>ID</Th>
                    <Th>Name</Th>
                    <Th>Nickname</Th> {/* Add Nickname column */}
                    <Th>Phone</Th>
                    <Th>NIC</Th>
                    <Th>Email</Th>
                    <Th>Work Type</Th>
                    <Th>Start Date</Th>
                    {isAdmin && <Th>Action</Th>}
                  </Tr>
                </Thead>
                <Tbody>
                  {employeesData.map((employee) => (
                      <Tr key={employee._id}>
                        <Td>{employee.employee_id}</Td>
                        <Td>{`${employee.firstName} ${employee.lastName}`}</Td>
                        <Td>{employee.nickname || '-'}</Td> {/* Display nickname */}
                        <Td>{employee.phone}</Td>
                        <Td>{employee.nic}</Td>
                        <Td>{employee.email}</Td>
                        <Td>{employee.workType}</Td>
                        <Td>{employee.startDate ? new Date(employee.startDate).toLocaleDateString() : '-'}</Td>
                        {isAdmin && (
                            <Td>
                              <Button size='sm' colorScheme='blue' onClick={() => openEditEmployeeModal(employee)}>
                                Edit
                              </Button>
                              <Button
                                  size='sm'
                                  colorScheme='red'
                                  ml={2}
                                  onClick={() => handleDeleteEmployee(employee._id)}
                              >
                                Delete
                              </Button>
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

export default Employees;
