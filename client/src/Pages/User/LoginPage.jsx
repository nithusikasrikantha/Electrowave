import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Smartphone, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { setUser, setLoading, setError, clearError } from '../../store/authSlice';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api/users';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('user');
  
  // Validation states
  const [validationErrors, setValidationErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isFormValid, setIsFormValid] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);

  // Clear error when component mounts or when user starts typing
  useEffect(() => {
    dispatch(clearError());
  }, [email, password, role, dispatch]);

  // Validation functions
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) return 'Email is required';
    if (!emailRegex.test(email)) return 'Please enter a valid email address';
    return '';
  };

  const validatePassword = (password) => {
    if (!password) return 'Password is required';
    if (password.length < 6) return 'Password must be at least 6 characters';
    return '';
  };

  // Real-time validation effect
  useEffect(() => {
    const errors = {};
    
    if (touched.email) {
      const emailError = validateEmail(email);
      if (emailError) errors.email = emailError;
    }
    
    if (touched.password) {
      const passwordError = validatePassword(password);
      if (passwordError) errors.password = passwordError;
    }

    setValidationErrors(errors);
    
    // Check if form is valid
    const isValid = email && password && 
                   validateEmail(email) === '' && 
                   validatePassword(password) === '';
    setIsFormValid(isValid);
  }, [email, password, touched]);

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Mark all fields as touched for validation display
    setTouched({ email: true, password: true });
    
    // Validate all fields
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    
    if (emailError || passwordError) {
      setValidationErrors({
        email: emailError,
        password: passwordError
      });
      return;
    }

    dispatch(clearError());
    dispatch(setLoading(true));

    try {
      console.log('Attempting login with:', { email, role }); // Debug log
      
      const response = await axios.post(`${API_URL}/login`, { 
        email: email.trim(), 
        password, 
        role 
      }, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 10000, // 10 second timeout
      });

      console.log('Login response:', response.data);

      const { token, user } = response.data;
      if (!token || !user) {
        throw new Error('Invalid response from server');
      }

      // Store user data
      dispatch(setUser({ user, token }));

      // Navigate based on user role (not selected role)
      if (user.role === 'admin') {
        navigate('/product');
      } else {
        navigate('/');
      }

      // Fetch additional profile data
      try {
        const profileResponse = await axios.get(`${API_URL}/profile`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 5000,
        });
        console.log('Profile response:', profileResponse.data);
        if (profileResponse.data.user) {
          dispatch(setUser({ user: profileResponse.data.user, token }));
        }
      } catch (profileError) {
        console.error('Profile fetch error:', profileError);
        // Don't fail the login if profile fetch fails
      }
    } catch (error) {
      console.error('Login error:', error);
      
      let errorMessage = 'Login failed. Please try again.';
      
      if (error.code === 'ECONNABORTED') {
        errorMessage = 'Request timeout. Please check your connection and try again.';
      } else if (error.response) {
        // Server responded with error status
        const status = error.response.status;
        const serverMessage = error.response.data?.message;
        
        if (status === 400) {
          errorMessage = serverMessage || 'Invalid email or password.';
        } else if (status === 403) {
          errorMessage = serverMessage || 'Access denied. Please check your role selection.';
        } else if (status === 500) {
          errorMessage = 'Server error. Please try again later.';
        } else {
          errorMessage = serverMessage || `Login failed (${status}). Please try again.`;
        }
      } else if (error.request) {
        // Request was made but no response received
        errorMessage = 'Unable to connect to server. Please check your internet connection.';
      }
      
      dispatch(setError(errorMessage));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const getFieldClassName = (fieldName) => {
    const baseClass = "w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition duration-200 bg-slate-50";
    const hasError = touched[fieldName] && validationErrors[fieldName];
    const isValid = touched[fieldName] && !validationErrors[fieldName] && 
                   ((fieldName === 'email' && email) || (fieldName === 'password' && password));
    
    if (hasError) {
      return `${baseClass} border-red-300 focus:ring-red-500 focus:border-red-500`;
    } else if (isValid) {
      return `${baseClass} border-green-300 focus:ring-green-500 focus:border-green-500`;
    } else {
      return `${baseClass} border-slate-300 focus:ring-blue-500 focus:border-transparent`;
    }
  };

  const ValidationIcon = ({ fieldName }) => {
    const hasError = touched[fieldName] && validationErrors[fieldName];
    const isValid = touched[fieldName] && !validationErrors[fieldName] && 
                   ((fieldName === 'email' && email) || (fieldName === 'password' && password));
    
    if (hasError) {
      return <AlertCircle className="h-5 w-5 text-red-500" />;
    } else if (isValid) {
      return <CheckCircle className="h-5 w-5 text-green-500" />;
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-800 flex items-center justify-center p-4">
      <div className="bg-white/95 backdrop-blur-md p-8 rounded-xl shadow-2xl w-full max-w-md transform transition-all duration-300 hover:scale-105 border border-slate-200">
        <div className="flex items-center justify-center mb-6">
          <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center mr-3">
            <Smartphone className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-slate-900">Welcome Back</h2>
        </div>
        
        {error && (
          <div className="text-red-600 text-sm mb-4 text-center bg-red-50 p-3 rounded-lg border border-red-200">
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Email</label>
            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => handleBlur('email')}
                className={getFieldClassName('email')}
                placeholder="your@email.com"
                required
                autoComplete="email"
              />
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                <ValidationIcon fieldName="email" />
              </div>
            </div>
            {touched.email && validationErrors.email && (
              <p className="mt-1 text-sm text-red-600 flex items-center">
                <AlertCircle className="h-4 w-4 mr-1" />
                {validationErrors.email}
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => handleBlur('password')}
                className={`${getFieldClassName('password')} pr-20`}
                placeholder="••••••••"
                required
                autoComplete="current-password"
              />
              <div className="absolute inset-y-0 right-0 flex items-center">
                <div className="pr-2">
                  <ValidationIcon fieldName="password" />
                </div>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="pr-3 flex items-center text-slate-600 hover:text-slate-800 transition duration-200"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
            {touched.password && validationErrors.password && (
              <p className="mt-1 text-sm text-red-600 flex items-center">
                <AlertCircle className="h-4 w-4 mr-1" />
                {validationErrors.password}
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200 bg-slate-50"
              required
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
            <p className="mt-1 text-xs text-slate-500">
              Select "Admin" only if you have admin privileges
            </p>
          </div>
          
          <button
            type="submit"
            disabled={loading || !isFormValid}
            className={`w-full py-3 px-6 rounded-lg transition-all duration-300 transform hover:-translate-y-1 shadow-lg font-semibold flex items-center justify-center ${
              loading || !isFormValid 
                ? 'bg-gray-400 cursor-not-allowed text-white' 
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {loading ? (
              <>
                <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Signing In...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>
        
        <div className="text-center mt-6 text-sm text-slate-600">
          <span>Don't have an account? </span>
          <Link to="/register" className="text-blue-600 hover:underline font-semibold">
            Register
          </Link>
        </div>
        
        {/* Debug info - remove in production */}
        {process.env.NODE_ENV === 'development' && (
          <div className="mt-4 text-xs text-gray-400">
            <p>Admin credentials: admin@gmail.com / admin@1234</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoginPage;