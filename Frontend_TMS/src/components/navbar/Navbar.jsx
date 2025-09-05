import * as React from 'react';
import "./navbar.css";
import { IoIosNotifications } from "react-icons/io";

function Navbar() {
    // Get current date and day
    const currentDate = new Date();
    const options = { weekday: 'long' };
    const dayName = currentDate.toLocaleDateString('en-US', options);
    const formattedDate = currentDate.toLocaleDateString('en-GB');
    
    // Determine page title based on current route
    const getPageTitle = () => {
        const path = window.location.pathname;
        
        if (path.includes('/dashboard')) return 'Dashboard';
        if (path.includes('/vehicles')) return 'Vehicles';
        if (path.includes('/employees')) return 'Employees';
        if (path.includes('/dailyreports')) return 'Daily Reports';
        if (path.includes('/expenses')) return 'Repairs';
        if (path.includes('/logout')) return 'Logout';
        
        return 'Dashboard'; // Default
    };
    
    return (
        <div className='nav-main-container'>
            <div>
                <p className='nav-main-text'>{getPageTitle()}</p>
            </div>
            <div className='nav-notification-container'>
                <div className='task-read' style={{ backgroundColor: 'gray' }}>
                    <IoIosNotifications className='read-icon' />
                </div>

                <div>
                    <p className='nav-day-text'>{dayName}</p>
                    <p className='nav-date-text'>{formattedDate}</p>
                </div>
            </div>
        </div>
    )
}

export default Navbar;
