import React, { useState, useEffect } from 'react';
import "./sidenav.css";
import { MdDashboard, MdInsertInvitation, MdOutlineReport } from "react-icons/md";
import { FaPeopleGroup, FaCar, FaMoneyBillTrendUp } from "react-icons/fa6";
import { LuLogOut, LuMenu, LuChevronLeft } from "react-icons/lu";
import profile from '../../assets/sidenav/profile.png';
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useToast } from '@chakra-ui/react';

function Sidenav() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Get user data from localStorage
  const userName = localStorage.getItem('tm_name') || 'User';
  const userEmail = localStorage.getItem('tm_email') || 'user@example.com';

  const handleLogout = () => {
    localStorage.removeItem('tm_token');
    localStorage.removeItem('tm_name');
    localStorage.removeItem('tm_email');
    localStorage.removeItem('tm_role');

    toast({
      title: 'Logged out successfully!',
      status: 'success',
      position: 'top',
      duration: 3000,
      isClosable: true,
    });

    navigate('/');
  };

  const toggleSidebar = () => {
    const newCollapsedState = !isCollapsed;
    setIsCollapsed(newCollapsedState);
    updateContainerStyles(newCollapsedState);
  };

  const updateContainerStyles = (collapsed) => {
    const leftContainer = document.querySelector('.app-main-left-container');
    const rightContainer = document.querySelector('.app-main-right-container');

    if (leftContainer && rightContainer) {
      if (collapsed) {
        leftContainer.classList.add('collapsed');
        rightContainer.classList.add('expanded');

        setTimeout(() => {
          leftContainer.style.width = '100px';
          rightContainer.style.width = 'calc(100% - 80px)';
        }, 10);
      } else {
        leftContainer.classList.remove('collapsed');
        rightContainer.classList.remove('expanded');

        setTimeout(() => {
          leftContainer.style.width = '';
          rightContainer.style.width = '';
        }, 10);
      }
    }
  };

  // ✅ Auto-collapse after 3 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsCollapsed(true);
      updateContainerStyles(true);
    }, 3000); // 3 seconds

    return () => clearTimeout(timer);
  }, []);

  return (
      <div className={`sidenav-main-container ${isCollapsed ? 'collapsed' : ''}`}>
        {/* Toggle Button */}
        <div className="sidenav-toggle" onClick={toggleSidebar}>
          {isCollapsed ? <LuMenu className='toggle-icon' /> : <LuChevronLeft className='toggle-icon' />}
        </div>

        <div className='sidenav-profile-container'>
          <img className='sidenav-profile-img' src={profile} alt="Profile" />
          {!isCollapsed && (
              <>
                <p className='sidenav-profile-name'>{userName}</p>
                <p className='sidenav-profile-email'>{userEmail}</p>
              </>
          )}
        </div>

        <div className='sidenav-list-main-container'>
          <Link to="/admin/dashboard">
            <div className={`sidenav-list ${location.pathname === "/admin/dashboard" ? "default-hover" : ""}`}>
              <span><MdDashboard className='sidenav-icon' /></span>
              {!isCollapsed && <p className='sidenav-list-text'>Dashboard</p>}
            </div>
          </Link>
          <Link to="/admin/vehicles">
            <div className={`sidenav-list ${location.pathname === "/admin/vehicles" ? "default-hover" : ""}`}>
              <span><FaCar className='sidenav-icon' /></span>
              {!isCollapsed && <p className='sidenav-list-text'>Vehicles</p>}
            </div>
          </Link>
          <Link to="/admin/employees">
            <div className={`sidenav-list ${location.pathname === "/admin/employees" ? "default-hover" : ""}`}>
              <span><FaPeopleGroup className='sidenav-icon' /></span>
              {!isCollapsed && <p className='sidenav-list-text'>Employees</p>}
            </div>
          </Link>
          <Link to="/admin/dailyreports">
            <div className={`sidenav-list ${location.pathname === "/admin/dailyreports" ? "default-hover" : ""}`}>
              <span><MdOutlineReport className='sidenav-icon' /></span>
              {!isCollapsed && <p className='sidenav-list-text'>Daily Reports</p>}
            </div>
          </Link>
          <Link to="/admin/expenses">
            <div className={`sidenav-list ${location.pathname === "/admin/expenses" ? "default-hover" : ""}`}>
              <span><FaMoneyBillTrendUp className='sidenav-icon' /></span>
              {!isCollapsed && <p className='sidenav-list-text'>Repairs</p>}
            </div>
          </Link>

          {/* Logout Button */}
          <div className='sidenav-list' onClick={handleLogout} style={{ cursor: 'pointer' }}>
            <span><LuLogOut className='sidenav-icon' /></span>
            {!isCollapsed && <p className='sidenav-list-text'>Logout</p>}
          </div>
        </div>
      </div>
  );
}

export default Sidenav;
