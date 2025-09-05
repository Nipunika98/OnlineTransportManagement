import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
// import Register from './layouts/auth/Register.jsx';
import Login from './layouts/auth/Login.jsx';
import Dashboard from './layouts/dashboard/Dashboard.jsx';
import Employees from './layouts/employees/Employees.jsx'
import Vehicles from './layouts/vehicle/Vehicle.jsx'
import Projects from './layouts/projects/Projects.jsx'
import Tasks from './layouts/tasks/Tasks.jsx'
import Timesheets from './layouts/timesheets/Timesheets.jsx'
import Attendance from './layouts/attendance/Attendance.jsx'
import DailyReports from './layouts/dailyreport/DailyReports.jsx';
import Expenses from './layouts/expenses/Expenses.jsx';

function App() {
  return (
    <>

      <Router>
        <Routes>
          <Route path='/' element={<Login />} />
          {/* <Route path='/register' element={<Register />} /> */}
          <Route path='/admin/dashboard' element={<Dashboard />} />
          <Route path='/admin/employees' element={<Employees />} />
          <Route path='/admin/vehicles' element={<Vehicles />} />
          <Route path='/admin/projects' element={<Projects />} />
          <Route path='/admin/tasks' element={<Tasks />} />
          <Route path='/admin/timesheets' element={<Timesheets />} />
          <Route path='/admin/attendance' element={<Attendance />} />
          <Route path='/admin/dailyreports' element={<DailyReports />} /> 
          <Route path='/admin/expenses' element={<Expenses />} />
        </Routes>
      </Router>
    </>
  )
}

export default App;
