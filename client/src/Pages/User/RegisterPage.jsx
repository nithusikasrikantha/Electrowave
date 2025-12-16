import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Smartphone, Eye, EyeOff, AlertCircle, CheckCircle, Info } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { setUser, setLoading, setError, clearError } from '../../store/authSlice';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api/users';

const RegisterPage = () => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Validation states
  const [validationErrors, setValidationErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isFormValid, setIsFormValid] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    feedback: []
  });

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);

  // Validation functions
  const validateName = (name, fieldName) => {
    if (!name.trim()) return `${fieldName} is required`;
    if (name.trim().length < 2) return `${fieldName} must be at least 2 characters`;
    if (!/^[a-zA-Z\s]+$/.test(name.trim())) return `${fieldName} can only contain letters and spaces`;
    return '';
  };

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) return 'Email is required';
    if (!emailRegex.test(email)) return 'Please enter a valid email address';
    return '';
  };

  const validatePassword = (password) => {
    if (!password) return 'Password is required';
    if (password.length < 8) return 'Password must be at least 8 characters';
    return '';
  };

  const calculatePasswordStrength = (password) => {
    let score = 0;
    const feedback = [];
    
    if (password.length >= 8) {
      score += 1;
    } else if (password.length > 0) {
      feedback.push('At least 8 characters');
    }
    
    if (/[A-Z]/.test(password)) {
      score += 1;
    } else if (password.length > 0) {
      feedback.push('One uppercase letter');
    }
    
    if (/[a-z]/.test(password)) {
      score += 1;
    } else if (password.length > 0) {
      feedback.push('One lowercase letter');
    }
    
    if (/\d/.test(password)) {
      score += 1;
    } else if (password.length > 0) {
      feedback.push('One number');
    }
    
    if (/[^A-Za-z0-9]/.test(password)) {
      score += 1;
    } else if (password.length > 0) {
      feedback.push('One special character');
    }
    
    return { score, feedback };
  };

  // Real-time validation effect
  useEffect(() => {
    const errors = {};
    
    if (touched.firstName) {
      const firstNameError = validateName(firstName, 'First name');
      if (firstNameError) errors.firstName = firstNameError;
    }
    
    if (touched.lastName) {
      const lastNameError = validateName(lastName, 'Last name');
      if (lastNameError) errors.lastName = lastNameError;
    }
    
    if (touched.email) {
      const emailError = validateEmail(email);
      if (emailError) errors.email = emailError;
    }
    
    if (touched.password) {
      const passwordError = validatePassword(password);
      if (passwordError) errors.password = passwordError;
    }

    setValidationErrors(errors);
    
    // Calculate password strength
    const strength = calculatePasswordStrength(password);
    setPasswordStrength(strength);
    
    // Check if form is valid
    const isValid = firstName && lastName && email && password && 
                   validateName(firstName, 'First name') === '' && 
                   validateName(lastName, 'Last name') === '' &&
                   validateEmail(email) === '' && 
                   validatePassword(password) === '';
    setIsFormValid(isValid);
  }, [firstName, lastName, email, password, touched]);

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Mark all fields as touched for validation display
    setTouched({ 
      firstName: true, 
      lastName: true, 
      email: true, 
      password: true 
    });
    
    // Validate all fields
    const firstNameError = validateName(firstName, 'First name');
    const lastNameError = validateName(lastName, 'Last name');
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    
    if (firstNameError || lastNameError || emailError || passwordError) {
      setValidationErrors({
        firstName: firstNameError,
        lastName: lastNameError,
        email: emailError,
        password: passwordError
      });
      return;
    }

    dispatch(clearError());
    dispatch(setLoading(true));

    try {
      const response = await axios.post(`${API_URL}/register`, {
        firstName,
        lastName,
        email,
        password,
      });
      console.log('Registration response:', response.data);

      const { token, user } = response.data;
      if (!token || !user) {
        throw new Error('Invalid response from server');
      }

      dispatch(setUser({ user, token }));
      navigate('/login');
    } catch (error) {
      console.error('Registration error:', error.response?.data || error.message);
      dispatch(setError(error.response?.data?.message || 'Registration failed'));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const getFieldClassName = (fieldName) => {
    const baseClass = "w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 transition duration-200 bg-slate-50";
    const hasError = touched[fieldName] && validationErrors[fieldName];
    const isValid = touched[fieldName] && !validationErrors[fieldName] && 
                   ((fieldName === 'firstName' && firstName) || 
                    (fieldName === 'lastName' && lastName) ||
                    (fieldName === 'email' && email) || 
                    (fieldName === 'password' && password));
    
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
                   ((fieldName === 'firstName' && firstName) || 
                    (fieldName === 'lastName' && lastName) ||
                    (fieldName === 'email' && email) || 
                    (fieldName === 'password' && password));
    
    if (hasError) {
      return <AlertCircle className="h-5 w-5 text-red-500" />;
    } else if (isValid) {
      return <CheckCircle className="h-5 w-5 text-green-500" />;
    }
    return null;
  };

  const getPasswordStrengthColor = () => {
    if (passwordStrength.score <= 1) return 'bg-red-500';
    if (passwordStrength.score <= 2) return 'bg-yellow-500';
    if (passwordStrength.score <= 3) return 'bg-blue-500';
    return 'bg-green-500';
  };

  const getPasswordStrengthText = () => {
    if (passwordStrength.score <= 1) return 'Weak';
    if (passwordStrength.score <= 2) return 'Fair';
    if (passwordStrength.score <= 3) return 'Good';
    return 'Strong';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-800 flex items-center justify-center p-4">
      <div className="bg-white/95 backdrop-blur-md p-8 rounded-xl shadow-2xl w-full max-w-md transform transition-all duration-300 hover:scale-105 border border-slate-200">
        <div className="flex items-center justify-center mb-6">
          <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center mr-3">
            <Smartphone className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-slate-900">Join TechHub</h2>
        </div>
        
        {error && (
          <div className="text-red-600 text-sm mb-4 text-center bg-red-50 p-3 rounded-lg border border-red-200">
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">First Name</label>
              <div className="relative">
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  onBlur={() => handleBlur('firstName')}
                  className={getFieldClassName('firstName')}
                  placeholder="John"
                  required
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                  <ValidationIcon fieldName="firstName" />
                </div>
              </div>
              {touched.firstName && validationErrors.firstName && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="h-4 w-4 mr-1" />
                  {validationErrors.firstName}
                </p>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Last Name</label>
              <div className="relative">
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  onBlur={() => handleBlur('lastName')}
                  className={getFieldClassName('lastName')}
                  placeholder="Doe"
                  required
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                  <ValidationIcon fieldName="lastName" />
                </div>
              </div>
              {touched.lastName && validationErrors.lastName && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="h-4 w-4 mr-1" />
                  {validationErrors.lastName}
                </p>
              )}
            </div>
          </div>
          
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
            
            {/* Password strength indicator */}
            {password && (
              <div className="mt-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-600">Password strength</span>
                  <span className={`text-xs font-medium ${
                    passwordStrength.score <= 1 ? 'text-red-600' :
                    passwordStrength.score <= 2 ? 'text-yellow-600' :
                    passwordStrength.score <= 3 ? 'text-blue-600' : 'text-green-600'
                  }`}>
                    {getPasswordStrengthText()}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all duration-300 ${getPasswordStrengthColor()}`}
                    style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                  />
                </div>
                {passwordStrength.feedback.length > 0 && (
                  <div className="mt-2 text-xs text-slate-600">
                    <p className="flex items-center mb-1">
                      <Info className="h-3 w-3 mr-1" />
                      Missing:
                    </p>
                    <ul className="ml-4 space-y-0.5">
                      {passwordStrength.feedback.map((item, index) => (
                        <li key={index}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            
            {touched.password && validationErrors.password && (
              <p className="mt-1 text-sm text-red-600 flex items-center">
                <AlertCircle className="h-4 w-4 mr-1" />
                {validationErrors.password}
              </p>
            )}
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
                Registering...
              </>
            ) : (
              'Create Account'
            )}
          </button>
        </form>
        
        <div className="text-center mt-6 text-sm text-slate-600">
          <span>Already have an account? </span>
          <Link to="/login" className="text-blue-600 hover:underline font-semibold">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;