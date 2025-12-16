import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { currentUser } from '../../store/authSlice';
import { setUser, updateUser, logout, setLoading, setError, clearError } from '../../store/authSlice';
import { Camera, Mail, Phone, MapPin, Calendar, Edit2, Save, X, LogOut, User, Trash2, AlertCircle, CheckCircle } from 'lucide-react';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api/users';

// Validation rules
const validationRules = {
  firstName: {
    required: true,
    minLength: 2,
    maxLength: 50,
    pattern: /^[a-zA-Z\s'-]+$/,
    message: 'First name must be 2-50 characters and contain only letters, spaces, hyphens, or apostrophes'
  },
  lastName: {
    required: true,
    minLength: 2,
    maxLength: 50,
    pattern: /^[a-zA-Z\s'-]+$/,
    message: 'Last name must be 2-50 characters and contain only letters, spaces, hyphens, or apostrophes'
  },
  email: {
    required: true,
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: 'Please enter a valid email address'
  },
  phoneNumber: {
    required: false,
    pattern: /^(\+94)?[1-9][0-9]{8}$/,
    message: 'Please enter a valid Sri Lankan phone number (9 digits starting with 1-9, +94 prefix optional)'
  },
  dateOfBirth: {
    required: false,
    customValidation: (value) => {
      if (!value) return true; // Optional field
      const date = new Date(value);
      const today = new Date();
      if (date > today) return false; // Prevent future dates
      const age = today.getFullYear() - date.getFullYear();
      const monthDiff = today.getMonth() - date.getMonth();
      const actualAge = monthDiff < 0 || (monthDiff === 0 && today.getDate() < date.getDate()) ? age - 1 : age;
      return actualAge >= 13 && actualAge <= 120;
    },
    message: 'Age must be between 13 and 120 years and not in the future'
  },
  address: {
    required: false,
    maxLength: 200,
    message: 'Address must be less than 200 characters'
  },
  bio: {
    required: false,
    maxLength: 500,
    message: 'Bio must be less than 500 characters'
  }
};

// Validation function
const validateField = (fieldName, value, rules) => {
  const rule = rules[fieldName];
  if (!rule) return { isValid: true, message: '' };

  // Check if required field is empty
  if (rule.required && (!value || value.toString().trim() === '')) {
    return { isValid: false, message: `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} is required` };
  }

  // Skip other validations if field is empty and not required
  if (!rule.required && (!value || value.toString().trim() === '')) {
    return { isValid: true, message: '' };
  }

  // Check minimum length
  if (rule.minLength && value.length < rule.minLength) {
    return { isValid: false, message: rule.message };
  }

  // Check maximum length
  if (rule.maxLength && value.length > rule.maxLength) {
    return { isValid: false, message: rule.message };
  }

  // Check pattern
  if (rule.pattern && !rule.pattern.test(value)) {
    return { isValid: false, message: rule.message };
  }

  // Check custom validation
  if (rule.customValidation && !rule.customValidation(value)) {
    return { isValid: false, message: rule.message };
  }

  return { isValid: true, message: '' };
};

// Validate profile picture
const validateProfilePicture = (file) => {
  if (!file) return { isValid: true, message: '' };

  const maxSize = 5 * 1024 * 1024; // 5MB
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];

  if (!allowedTypes.includes(file.type)) {
    return { isValid: false, message: 'Please upload a JPEG or PNG image' };
  }

  if (file.size > maxSize) {
    return { isValid: false, message: 'Image must be less than 5MB' };
  }

  return { isValid: true, message: '' };
};

// Format Sri Lankan phone number
const formatSriLankanPhoneNumber = (value) => {
  // Handle empty input
  if (!value || value.trim() === '') {
    return '';
  }

  // Remove all non-digits
  let cleaned = value.replace(/\D/g, '');

  // Handle partial input during typing (don't format yet)
  if (cleaned.length < 9) {
    return cleaned;
  }

  // If it starts with 94 and is 11 digits, add + prefix
  if (cleaned.startsWith('94') && cleaned.length === 11) {
    return '+' + cleaned;
  }

  // If it's a 9-digit local number, add +94 prefix
  if (cleaned.length === 9 && !cleaned.startsWith('0')) {
    return '+94' + cleaned;
  }

  // If it starts with 0 and is 10 digits, remove 0 and add +94
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    return '+94' + cleaned.substring(1);
  }

  // Return cleaned value for invalid formats
  return cleaned;
};

function UserProfile() {
  const { user, loading, error, isAuthenticated, token } = useSelector((state) => state.auth);
  const currentUserData = useSelector((state) => currentUser(state));
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editData, setEditData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    dateOfBirth: '',
    address: '',
    bio: '',
    profilePicture: null,
    previewImage: null,
  });

  // Validation state
  const [validationErrors, setValidationErrors] = useState({});
  const [touchedFields, setTouchedFields] = useState({});
  const [isFormValid, setIsFormValid] = useState(false);

  // Get today's date in YYYY-MM-DD format for max attribute
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    fetchProfile();
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (currentUserData) {
      const newEditData = {
        firstName: currentUserData.firstName || '',
        lastName: currentUserData.lastName || '',
        email: currentUserData.email || '',
        phoneNumber: currentUserData.phoneNumber || '',
        dateOfBirth: currentUserData.dateOfBirth ? currentUserData.dateOfBirth.split('T')[0] : '',
        address: currentUserData.address || '',
        bio: currentUserData.bio || '',
        profilePicture: null,
        previewImage: currentUserData.profilePicture ? `http://localhost:5000${currentUserData.profilePicture}` : null,
      };
      setEditData(newEditData);
      validateAllFields(newEditData);
    } else {
      const emptyData = {
        firstName: '',
        lastName: '',
        email: '',
        phoneNumber: '',
        dateOfBirth: '',
        address: '',
        bio: '',
        profilePicture: null,
        previewImage: null,
      };
      setEditData(emptyData);
      validateAllFields(emptyData);
    }
  }, [currentUserData]);

  // Real-time validation effect
  useEffect(() => {
    if (isEditing) {
      validateAllFields(editData);
    }
  }, [editData, isEditing]);

  const validateAllFields = (data) => {
    const errors = {};
    let formValid = true;

    Object.keys(validationRules).forEach(fieldName => {
      const validation = validateField(fieldName, data[fieldName], validationRules);
      if (!validation.isValid) {
        errors[fieldName] = validation.message;
        formValid = false;
      }
    });

    // Validate profile picture if present
    if (data.profilePicture) {
      const pictureValidation = validateProfilePicture(data.profilePicture);
      if (!pictureValidation.isValid) {
        errors.profilePicture = pictureValidation.message;
        formValid = false;
      }
    }

    setValidationErrors(errors);
    setIsFormValid(formValid);
  };

  const handleFieldChange = (fieldName, value) => {
    // For phoneNumber, allow raw input during typing
    const newEditData = { ...editData, [fieldName]: value };
    setEditData(newEditData);
    
    // Mark field as touched
    setTouchedFields(prev => ({ ...prev, [fieldName]: true }));
  };

  const handleFieldBlur = (fieldName) => {
    setTouchedFields(prev => ({ ...prev, [fieldName]: true }));
    
    // Format phone number on blur
    if (fieldName === 'phoneNumber' && editData.phoneNumber) {
      const formatted = formatSriLankanPhoneNumber(editData.phoneNumber);
      if (formatted !== editData.phoneNumber) {
        setEditData(prev => ({ ...prev, phoneNumber: formatted }));
      }
    }
  };

  const fetchProfile = async () => {
    dispatch(setLoading(true));
    dispatch(clearError());
    try {
      const response = await axios.get(`${API_URL}/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.data.user) {
        dispatch(setUser({ user: response.data.user, token }));
      } else {
        dispatch(setError('No user data received from server'));
      }
    } catch (error) {
      dispatch(setError(error.response?.data?.message || 'Failed to fetch profile'));
      if (error.response?.status === 401) {
        dispatch(logout());
        navigate('/login');
      }
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleSave = async () => {
    // Format phone number before saving
    const formattedData = {
      ...editData,
      phoneNumber: editData.phoneNumber ? formatSriLankanPhoneNumber(editData.phoneNumber) : '',
    };
    validateAllFields(formattedData);
    
    if (!isFormValid) {
      // Mark all fields as touched to show errors
      const allFieldsTouched = {};
      Object.keys(validationRules).forEach(field => {
        allFieldsTouched[field] = true;
      });
      if (editData.profilePicture) {
        allFieldsTouched.profilePicture = true;
      }
      setTouchedFields(allFieldsTouched);
      return;
    }

    dispatch(setLoading(true));
    dispatch(clearError());
    const formData = new FormData();
    formData.append('firstName', formattedData.firstName.trim());
    formData.append('lastName', formattedData.lastName.trim());
    formData.append('email', formattedData.email.trim());
    formData.append('phoneNumber', formattedData.phoneNumber.trim());
    formData.append('dateOfBirth', formattedData.dateOfBirth);
    formData.append('address', formattedData.address.trim());
    formData.append('bio', formattedData.bio.trim());
    if (formattedData.profilePicture) {
      formData.append('profilePicture', formattedData.profilePicture);
    }

    try {
      const response = await axios.put(`${API_URL}/profile`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      dispatch(updateUser(response.data.user));
      setEditData((prev) => ({
        ...prev,
        phoneNumber: response.data.user.phoneNumber || '',
        previewImage: response.data.user.profilePicture ? `http://localhost:5000${response.data.user.profilePicture}` : null,
      }));
      await fetchProfile(); // Refresh profile to ensure consistency
      setIsEditing(false);
      setTouchedFields({});
      window.scrollTo(0, 0); // Scroll to top after successful save
    } catch (error) {
      dispatch(setError(error.response?.data?.message || 'Failed to update profile'));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleCancel = () => {
    setEditData({
      firstName: currentUserData?.firstName || '',
      lastName: currentUserData?.lastName || '',
      email: currentUserData?.email || '',
      phoneNumber: currentUserData?.phoneNumber || '',
      dateOfBirth: currentUserData?.dateOfBirth ? currentUserData.dateOfBirth.split('T')[0] : '',
      address: currentUserData?.address || '',
      bio: currentUserData?.bio || '',
      profilePicture: null,
      previewImage: currentUserData?.profilePicture ? `http://localhost:5000${currentUserData.profilePicture}` : null,
    });
    setIsEditing(false);
    setTouchedFields({});
    setValidationErrors({});
  };

  const handleDeleteAccount = async () => {
    setShowDeleteModal(false);
    dispatch(setLoading(true));
    dispatch(clearError());
    try {
      await axios.delete(`${API_URL}/account`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      dispatch(logout());
      navigate('/login');
    } catch (error) {
      dispatch(setError(error.response?.data?.message || 'Failed to delete account'));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validation = validateProfilePicture(file);
      if (!validation.isValid) {
        setValidationErrors(prev => ({ ...prev, profilePicture: validation.message }));
        setTouchedFields(prev => ({ ...prev, profilePicture: true }));
        return;
      }
      
      setEditData({
        ...editData,
        profilePicture: file,
        previewImage: URL.createObjectURL(file),
      });
      setValidationErrors(prev => ({ ...prev, profilePicture: '' }));
      setTouchedFields(prev => ({ ...prev, profilePicture: true }));
    }
  };

  const getInitials = (firstName, lastName) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
  };

  const getFieldClassName = (fieldName) => {
    const baseClass = "w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 transition-all";
    const hasError = touchedFields[fieldName] && validationErrors[fieldName];
    const isValid = touchedFields[fieldName] && !validationErrors[fieldName] && editData[fieldName];
    
    if (hasError) {
      return `${baseClass} border-red-300 focus:ring-red-500 focus:border-red-500`;
    } else if (isValid) {
      return `${baseClass} border-green-300 focus:ring-green-500 focus:border-green-500`;
    }
    return `${baseClass} border-gray-300 focus:ring-blue-500`;
  };

  const renderFieldError = (fieldName) => {
    if (touchedFields[fieldName] && validationErrors[fieldName]) {
      return (
        <div className="flex items-center mt-1 text-red-600 text-sm">
          <AlertCircle className="h-4 w-4 mr-1 flex-shrink-0" />
          <span>{validationErrors[fieldName]}</span>
        </div>
      );
    }
    return null;
  };

  const renderFieldSuccess = (fieldName) => {
    if (touchedFields[fieldName] && !validationErrors[fieldName] && editData[fieldName]) {
      return (
        <div className="flex items-center mt-1 text-green-600 text-sm">
          <CheckCircle className="h-4 w-4 mr-1 flex-shrink-0" />
          <span>Valid</span>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent"></div>
          <p className="mt-4 text-gray-700 text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  if (!currentUserData && !loading) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {error && (
          <div className="mb-6 p-4 bg-red-100 text-red-700 rounded-lg text-center text-sm">
            {error}
          </div>
        )}
        
        {/* Form validation summary */}
        {isEditing && Object.keys(validationErrors).some(key => touchedFields[key] && validationErrors[key]) && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center text-red-800 mb-2">
              <AlertCircle className="h-5 w-5 mr-2" />
              <span className="font-medium">Please fix the following errors:</span>
            </div>
            <ul className="text-sm text-red-700 list-disc list-inside space-y-1">
              {Object.keys(validationErrors).map(key => 
                touchedFields[key] && validationErrors[key] ? (
                  <li key={key}>{validationErrors[key]}</li>
                ) : null
              )}
            </ul>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full">
              <div className="flex items-center gap-2 mb-4">
                <AlertCircle className="h-6 w-6 text-red-600" />
                <h2 className="text-xl font-semibold text-gray-900">Confirm Account Deletion</h2>
              </div>
              <p className="text-gray-600 mb-6">
                Are you sure you want to delete your account? This action cannot be undone, and all your data will be permanently removed.
              </p>
              <div className="flex gap-4 justify-end">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 font-medium transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAccount}
                  className="px-4 py-2 bg-red-700 text-white rounded-lg hover:bg-red-800 font-medium transition-all"
                >
                  Delete Account
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-lg overflow-hidden mb-8">
          <div className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative flex-shrink-0">
                <div className="h-32 w-32 rounded-full overflow-hidden bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center text-2xl font-medium text-blue-700 shadow-md">
                  {editData.previewImage ? (
                    <img
                      src={editData.previewImage}
                      alt={`${editData.firstName} ${editData.lastName}`}
                      className="h-full w-full object-cover"
                    />
                  ) : currentUserData?.profilePicture ? (
                    <img
                      src={`http://localhost:5000${currentUserData.profilePicture}`}
                      alt={`${currentUserData.firstName} ${currentUserData.lastName}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getInitials(currentUserData?.firstName, currentUserData?.lastName)
                  )}
                </div>
                {isEditing && (
                  <div>
                    <label className="absolute bottom-0 right-0 h-10 w-10 rounded-full bg-blue-500 text-white flex items-center justify-center hover:bg-blue-600 transition-colors cursor-pointer shadow-md">
                      <Camera className="h-5 w-5" />
                      <input
                        type="file"
                        accept="image/jpeg,image/png"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                    {touchedFields.profilePicture && validationErrors.profilePicture && (
                      <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 whitespace-nowrap bg-red-100 text-red-600 text-xs px-2 py-1 rounded">
                        {validationErrors.profilePicture}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-4 text-center sm:text-left">
                <div className="space-y-2">
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                    {`${currentUserData?.firstName || editData.firstName} ${currentUserData?.lastName || editData.lastName}`}
                  </h1>
                  <p className="text-gray-700">{currentUserData?.email || editData.email}</p>
                  <p className="text-sm text-gray-500">
                    Member since {currentUserData?.createdAt ? new Date(currentUserData.createdAt).toLocaleDateString() : ''}
                  </p>
                </div>
                <p className="text-gray-600 max-w-2xl">{currentUserData?.bio || editData.bio || 'No bio provided'}</p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center sm:justify-start">
                  <button
                    onClick={() => setIsEditing(!isEditing)}
                    className={`px-4 py-2 rounded-lg flex items-center justify-center font-medium transition-all ${
                      isEditing
                        ? 'border border-gray-300 text-gray-700 hover:bg-gray-100'
                        : 'bg-blue-500 text-white hover:bg-blue-600'
                    }`}
                  >
                    {isEditing ? (
                      <>
                        <X className="mr-2 h-4 w-4" />
                        Cancel
                      </>
                    ) : (
                      <>
                        <Edit2 className="mr-2 h-4 w-4" />
                        Edit Profile
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      dispatch(logout());
                      navigate('/login');
                    }}
                    className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 flex items-center justify-center font-medium transition-all"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </button>
                  {isEditing && (
                    <button
                      onClick={() => setShowDeleteModal(true)}
                      className="px-4 py-2 bg-red-700 text-white rounded-lg hover:bg-red-800 flex items-center justify-center font-medium transition-all"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete Account
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="p-6 sm:p-8 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <User className="h-5 w-5 text-blue-500" />
              <h2 className="text-xl font-semibold text-gray-900">Personal Information</h2>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              {isEditing ? 'Update your personal information' : 'Your account details'}
            </p>
          </div>
          <div className="p-6 sm:p-8">
            {isEditing ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-1">
                      First Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="firstName"
                      value={editData.firstName}
                      onChange={(e) => handleFieldChange('firstName', e.target.value)}
                      onBlur={() => handleFieldBlur('firstName')}
                      placeholder="Enter your first name"
                      className={getFieldClassName('firstName')}
                    />
                    {renderFieldError('firstName')}
                    {renderFieldSuccess('firstName')}
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      value={editData.email}
                      onChange={(e) => handleFieldChange('email', e.target.value)}
                      onBlur={() => handleFieldBlur('email')}
                      placeholder="Enter your email"
                      className={getFieldClassName('email')}
                    />
                    {renderFieldError('email')}
                    {renderFieldSuccess('email')}
                  </div>
                  <div>
                    <label htmlFor="dateOfBirth" className="block text-sm font-medium text-gray-700 mb-1">
                      Date of Birth
                    </label>
                    <input
                      id="dateOfBirth"
                      type="date"
                      value={editData.dateOfBirth}
                      onChange={(e) => handleFieldChange('dateOfBirth', e.target.value)}
                      onBlur={() => handleFieldBlur('dateOfBirth')}
                      max={today}
                      className={getFieldClassName('dateOfBirth')}
                    />
                    {renderFieldError('dateOfBirth')}
                    {renderFieldSuccess('dateOfBirth')}
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-1">
                      Last Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="lastName"
                      value={editData.lastName}
                      onChange={(e) => handleFieldChange('lastName', e.target.value)}
                      onBlur={() => handleFieldBlur('lastName')}
                      placeholder="Enter your last name"
                      className={getFieldClassName('lastName')}
                    />
                    {renderFieldError('lastName')}
                    {renderFieldSuccess('lastName')}
                  </div>
                  <div>
                    <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 mb-1">
                      Phone Number
                      <span className="text-gray-500 text-xs ml-2">
                        (Sri Lankan format: +94XXXXXXXXX)
                      </span>
                    </label>
                    <div className="relative">
                      <input
                        id="phoneNumber"
                        value={editData.phoneNumber}
                        onChange={(e) => handleFieldChange('phoneNumber', e.target.value)}
                        onBlur={() => handleFieldBlur('phoneNumber')}
                        placeholder="+94771234567 or 771234567"
                        className={getFieldClassName('phoneNumber')}
                      />
                    </div>
                    {renderFieldError('phoneNumber')}
                    {renderFieldSuccess('phoneNumber')}
                    {!touchedFields.phoneNumber || !validationErrors.phoneNumber ? (
                      <div className="text-xs text-gray-500 mt-1">
                        Examples: +94771234567, 771234567
                      </div>
                    ) : null}
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
                    Address
                    <span className="text-gray-500 text-xs ml-2">
                      ({editData.address.length}/200)
                    </span>
                  </label>
                  <input
                    id="address"
                    value={editData.address}
                    onChange={(e) => handleFieldChange('address', e.target.value)}
                    onBlur={() => handleFieldBlur('address')}
                    placeholder="Enter your address"
                    className={getFieldClassName('address')}
                  />
                  {renderFieldError('address')}
                  {renderFieldSuccess('address')}
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="bio" className="block text-sm font-medium text-gray-700 mb-1">
                    Bio
                    <span className="text-gray-500 text-xs ml-2">
                      ({editData.bio.length}/500)
                    </span>
                  </label>
                  <textarea
                    id="bio"
                    value={editData.bio}
                    onChange={(e) => handleFieldChange('bio', e.target.value)}
                    onBlur={() => handleFieldBlur('bio')}
                    rows={4}
                    placeholder="Tell us about yourself"
                    className={`${getFieldClassName('bio')} resize-none`}
                  />
                  {renderFieldError('bio')}
                  {renderFieldSuccess('bio')}
                </div>
                <div className="md:col-span-2 flex gap-4">
                  <button
                    onClick={handleSave}
                    disabled={loading || !isFormValid}
                    className={`flex-1 px-4 py-2 rounded-lg flex items-center justify-center font-medium transition-all ${
                      loading || !isFormValid
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : 'bg-blue-500 text-white hover:bg-blue-600'
                    }`}
                  >
                    {loading ? (
                      <>
                        <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" />
                        Save Changes
                      </>
                    )}
                  </button>
                  <button
                    onClick={handleCancel}
                    disabled={loading}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 font-medium transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                    <Mail className="h-5 w-5 text-blue-500 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-gray-700">Email</p>
                      <p className="text-sm text-gray-600">{currentUserData?.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                    <Phone className="h-5 w-5 text-blue-500 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-gray-700">Phone</p>
                      <p className="text-sm text-gray-600">{currentUserData?.phoneNumber || 'Not provided'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                    <Calendar className="h-5 w-5 text-blue-500 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-gray-700">Date of Birth</p>
                      <p className="text-sm text-gray-600">
                        {currentUserData?.dateOfBirth ? new Date(currentUserData.dateOfBirth).toLocaleDateString() : 'Not provided'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                    <MapPin className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-gray-700">Address</p>
                      <p className="text-sm text-gray-600">{currentUserData?.address || 'Not provided'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg">
                    <User className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-gray-700">Member Since</p>
                      <p className="text-sm text-gray-600">
                        {currentUserData?.createdAt ? new Date(currentUserData.createdAt).toLocaleDateString() : ''}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="md:col-span-2">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-700 mb-2">About</p>
                    <p className="text-sm text-gray-600">{currentUserData?.bio || 'Not provided'}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default UserProfile;