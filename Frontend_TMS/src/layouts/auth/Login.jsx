import React, { useState } from 'react';
import './login.css';
import loginImg from '../../assets/register/log.jpg';
import emailIcon from '../../assets/register/email.png';
import passwordIcon from '../../assets/register/password.png';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useToast, Spinner } from '@chakra-ui/react';

// Utility function for logout that can be used anywhere in the app
export const logoutUser = (navigate, toast) => {
  // Clear all authentication-related localStorage items
  localStorage.removeItem('tm_token');
  localStorage.removeItem('tm_name');
  localStorage.removeItem('tm_email');
  localStorage.removeItem('tm_role');
  
  // Show success message
  toast({
    title: 'Logged out successfully!',
    status: 'success',
    position: 'top',
    duration: 3000,
    isClosable: true,
  });
  
  // Redirect to login page
  navigate('/login');
};

const Login = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ 
    email: '', 
    password: '' 
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.email || !formData.password) {
      toast({
        title: 'Please fill all fields',
        status: 'warning',
        position: 'top',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setLoading(true);
    
    try {
      const response = await axios.post('/api/login', formData);
      const { token, user } = response.data;

      // Store user data in localStorage
      localStorage.setItem('tm_token', token);
      localStorage.setItem('tm_name', user.name);
      localStorage.setItem('tm_email', user.email);
      localStorage.setItem('tm_role', user.role);

      toast({
        title: 'Login successful!',
        status: 'success',
        position: 'top',
        duration: 3000,
        isClosable: true,
      });

      navigate('/admin/dashboard');
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Login failed. Please try again.';
      toast({
        title: errorMsg,
        status: 'error',
        position: 'top',
        duration: 5000,
        isClosable: true,
      });
      setFormData({ email: '', password: '' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='login-main-container'>
      <div className='login-container'>
        <div className='login-left-container'>
          <h1 className='signup-text'>Sign In</h1>
          <form onSubmit={handleSubmit}>
            <div className='input-main-container'>
              <img className='input-icon' src={emailIcon} alt="email" />
              <input
                placeholder='Email *'
                type='email'
                name='email'
                value={formData.email}
                onChange={handleChange}
                required
                autoComplete='username'
              />
            </div>
            <div className='input-main-container'>
              <img className='input-icon' src={passwordIcon} alt="password" />
              <input
                placeholder='Password *'
                type='password'
                name='password'
                value={formData.password}
                onChange={handleChange}
                required
                autoComplete='current-password'
              />
            </div>
            <button 
              className='login-btn' 
              type='submit'
              disabled={loading}
            >
              {loading ? <Spinner size='sm' color='white' /> : 'Login'}
            </button>
          </form>
         
        </div>
        <div className='login-right-container'>
          <img 
            className='login-img' 
            src={loginImg} 
            alt="Person using a computer" 
          />
        </div>
      </div>
    </div>
  );
};

export default Login;
