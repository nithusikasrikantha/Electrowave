import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { 
  Trash2, 
  Edit, 
  Save, 
  X, 
  Plus, 
  Search, 
  Filter, 
  BarChart3,
  Tag,
  Package,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  CheckCircle,
  Loader,
  RefreshCw
} from 'lucide-react';

// API Configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Enhanced debounce hook with immediate flag
const useDebounce = (value, delay, immediate = false) => {
  const [debouncedValue, setDebouncedValue] = useState(immediate ? value : '');

  useEffect(() => {
    if (immediate && !debouncedValue) {
      setDebouncedValue(value);
      return;
    }

    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay, immediate, debouncedValue]);

  return debouncedValue;
};

// Loading Component
const LoadingSpinner = ({ size = 'md' }) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
    xl: 'h-12 w-12'
  };

  return (
    <div className="flex items-center justify-center">
      <Loader className={`${sizeClasses[size]} animate-spin text-indigo-600`} />
    </div>
  );
};

// Empty State Component
const EmptyState = ({ icon: Icon, title, description, onRetry }) => (
  <div className="text-center py-12">
    <Icon className="mx-auto h-12 w-12 text-gray-400" />
    <h3 className="mt-4 text-lg font-medium text-gray-900">{title}</h3>
    <p className="mt-2 text-sm text-gray-500 mb-6">{description}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
      >
        <RefreshCw className="h-4 w-4" />
        Try Again
      </button>
    )}
  </div>
);

// Statistics Card Component
const StatCard = ({ icon: Icon, label, value, color = 'indigo', loading = false }) => {
  const colorClasses = {
    indigo: 'bg-indigo-50 text-indigo-600',
    green: 'bg-green-50 text-green-600',
    blue: 'bg-blue-50 text-blue-600',
    purple: 'bg-purple-50 text-purple-600'
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-all duration-200">
      <div className="flex items-center">
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600">{label}</p>
          <p className="text-2xl font-bold text-gray-900">
            {loading ? <LoadingSpinner size="sm" /> : value}
          </p>
        </div>
      </div>
    </div>
  );
};

// Brand Tag Component
const BrandTag = ({ brand, onRemove, isEditing, categoryId }) => (
  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium bg-gradient-to-r from-gray-50 to-gray-100 text-gray-800 border border-gray-200 hover:from-gray-100 hover:to-gray-200 transition-all duration-200">
    <Tag className="h-3 w-3" />
    {brand}
    {isEditing && (
      <button
        onClick={() => onRemove(categoryId, brand)}
        className="ml-1 text-red-500 hover:text-red-700 transition-colors p-0.5 rounded-full hover:bg-red-100"
        aria-label={`Remove ${brand}`}
      >
        <X className="h-3 w-3" />
      </button>
    )}
  </span>
);

// Search Results Info Component
const SearchInfo = ({ searchTerm, totalResults, isSearching }) => {
  if (!searchTerm && !isSearching) return null;
  
  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
      <div className="flex items-center gap-2">
        <Search className="h-4 w-4 text-blue-600" />
        {isSearching ? (
          <span className="text-sm text-blue-700 flex items-center gap-2">
            <LoadingSpinner size="sm" />
            Searching...
          </span>
        ) : (
          <span className="text-sm text-blue-700">
            {searchTerm ? (
              <>Found {totalResults} result{totalResults !== 1 ? 's' : ''} for "{searchTerm}"</>
            ) : (
              <>Showing {totalResults} categor{totalResults !== 1 ? 'ies' : 'y'}</>
            )}
          </span>
        )}
      </div>
    </div>
  );
};

// Delete Confirmation Modal Component
const DeleteConfirmationModal = ({ isOpen, onClose, onConfirm, categoryName }) => {
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 transition-opacity duration-300">
      <div 
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6 transform transition-all duration-300 scale-100"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
      >
        <div className="flex items-center gap-3 mb-4">
          <AlertCircle className="h-6 w-6 text-red-500" />
          <h2 id="delete-modal-title" className="text-xl font-bold text-gray-900">
            Confirm Deletion
          </h2>
        </div>
        <p className="text-gray-600 mb-6">
          Are you sure you want to delete the category "<strong>{categoryName}</strong>"? 
          This action cannot be undone.
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400"
            aria-label="Cancel deletion"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-red-500"
            aria-label={`Confirm deletion of ${categoryName}`}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

const ManageCategoriesBrands = () => {
  // State Management
  const [categories, setCategories] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  
  // UI State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterActive, setFilterActive] = useState('all');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [expandedCategories, setExpandedCategories] = useState(new Set());
  
  // Editing State
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', brands: [] });
  
  // Form State
  const [newCategory, setNewCategory] = useState('');
  const [newBrand, setNewBrand] = useState('');
  
  // Delete Modal State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState({ id: null, name: '' });

  // Debounced search with improved logic
  const debouncedSearchTerm = useDebounce(searchTerm, 400);

  // Client-side search and filter function
  const performClientSearch = useCallback((categoriesToSearch, searchQuery) => {
    if (!searchQuery || !searchQuery.trim()) {
      return categoriesToSearch;
    }

    const query = searchQuery.toLowerCase().trim();
    return categoriesToSearch.filter(category => {
      const nameMatch = category.name.toLowerCase().includes(query);
      const brandMatch = category.brands.some(brand => 
        brand.toLowerCase().includes(query)
      );
      return nameMatch || brandMatch;
    });
  }, []);

  // Enhanced API service with better error handling
  const api = useMemo(() => ({
    async fetchCategories(params = {}) {
      try {
        const queryParamsObj = {
          sortBy: 'updatedAt',
          sortOrder: 'desc',
          limit: 1000,
          ...params
        };

        const queryParams = new URLSearchParams(queryParamsObj).toString();
        
        console.log('Fetching categories with params:', queryParams);
        const response = await axios.get(`${API_BASE_URL}/categories?${queryParams}`, {
          timeout: 10000
        });
        
        return response.data;
      } catch (error) {
        console.error('API Error:', error);
        throw error;
      }
    },

    async fetchStats() {
      try {
        const response = await axios.get(`${API_BASE_URL}/categories/stats`, {
          timeout: 5000
        });
        return response.data;
      } catch (error) {
        console.error('Stats API Error:', error);
        throw error;
      }
    },

    async createCategory(data) {
      const response = await axios.post(`${API_BASE_URL}/categories`, data, {
        timeout: 5000
      });
      return response.data;
    },

    async updateCategory(id, data) {
      const response = await axios.put(`${API_BASE_URL}/categories/${id}`, data, {
        timeout: 5000
      });
      return response.data;
    },

    async deleteCategory(id) {
      const response = await axios.delete(`${API_BASE_URL}/categories/${id}`, {
        timeout: 5000
      });
      return response.data;
    }
  }), []);

  // Fetch all categories
  const fetchCategories = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else {
        setSearching(true);
      }
      
      setError(null);
      const result = await api.fetchCategories();
      const fetchedCategories = result.data || result.categories || result || [];
      
      console.log('Fetched categories:', fetchedCategories);
      setAllCategories(fetchedCategories);
      
    } catch (err) {
      console.error('Fetch categories error:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Failed to load categories';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
      setSearching(false);
    }
  }, [api]);

  const fetchStats = useCallback(async () => {
    try {
      const result = await api.fetchStats();
      setStats(result.data || result);
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  }, [api]);

  // Initial data fetch
  useEffect(() => {
    fetchCategories();
    fetchStats();
  }, [fetchCategories, fetchStats]);

  // Handle search with immediate feedback
  useEffect(() => {
    if (debouncedSearchTerm !== searchTerm) {
      setSearching(true);
    }
  }, [searchTerm, debouncedSearchTerm]);

  // Process categories with search, filter, and sort
  const processedCategories = useMemo(() => {
    let filtered = [...allCategories];

    if (debouncedSearchTerm) {
      filtered = performClientSearch(filtered, debouncedSearchTerm);
    }

    if (filterActive !== 'all') {
      filtered = filtered.filter(cat => 
        cat.isActive === (filterActive === 'true')
      );
    }

    filtered.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];

      if (sortBy === 'brandCount') {
        aValue = a.brands?.length || 0;
        bValue = b.brands?.length || 0;
      }

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    return filtered;
  }, [allCategories, debouncedSearchTerm, filterActive, sortBy, sortOrder, performClientSearch]);

  // Update categories when processing is complete
  useEffect(() => {
    setCategories(processedCategories);
    if (debouncedSearchTerm === searchTerm) {
      setSearching(false);
    }
  }, [processedCategories, debouncedSearchTerm, searchTerm]);

  // Category Management Functions
  const handleAddCategory = async () => {
    if (!newCategory.trim()) {
      toast.error('Category name is required');
      return;
    }

    try {
      const result = await api.createCategory({ name: newCategory.trim() });
      const newCat = result.data || result;
      
      setAllCategories(prev => [newCat, ...prev]);
      setCategories(prev => [newCat, ...prev]);
      setNewCategory('');
      toast.success('Category created successfully!');
      fetchStats();
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to create category';
      toast.error(errorMessage);
    }
  };

  const handleStartEditing = (category) => {
    setEditingCategoryId(category._id);
    setEditForm({
      name: category.name,
      brands: [...(category.brands || [])]
    });
    setExpandedCategories(prev => new Set([...prev, category._id]));
  };

  const handleSaveEdit = async () => {
    if (!editForm.name.trim()) {
      toast.error('Category name is required');
      return;
    }

    try {
      const result = await api.updateCategory(editingCategoryId, editForm);
      const updatedCat = result.data || result;
      
      setAllCategories(prev => prev.map(cat => 
        cat._id === editingCategoryId ? updatedCat : cat
      ));
      setCategories(prev => prev.map(cat => 
        cat._id === editingCategoryId ? updatedCat : cat
      ));
      
      setEditingCategoryId(null);
      setEditForm({ name: '', brands: [] });
      toast.success('Category updated successfully!');
      fetchStats();
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to update category';
      toast.error(errorMessage);
    }
  };

  const handleCancelEdit = () => {
    setEditingCategoryId(null);
    setEditForm({ name: '', brands: [] });
  };

  const handleOpenDeleteModal = (id, name) => {
    setCategoryToDelete({ id, name });
    setIsDeleteModalOpen(true);
  };

  const handleCloseDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setCategoryToDelete({ id: null, name: '' });
  };

  const handleDeleteCategory = async () => {
    const { id, name } = categoryToDelete;
    try {
      await api.deleteCategory(id);
      setAllCategories(prev => prev.filter(cat => cat._id !== id));
      setCategories(prev => prev.filter(cat => cat._id !== id));
      toast.success('Category deleted successfully!');
      fetchStats();
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to delete category';
      toast.error(errorMessage);
    } finally {
      handleCloseDeleteModal();
    }
  };

  // Brand Management
  const handleAddBrand = () => {
    if (!newBrand.trim()) {
      toast.error('Brand name is required');
      return;
    }

    const brandName = newBrand.trim();
    if (editForm.brands.includes(brandName)) {
      toast.error('Brand already exists in this category');
      return;
    }

    setEditForm(prev => ({
      ...prev,
      brands: [...prev.brands, brandName]
    }));
    setNewBrand('');
    toast.success('Brand added! Remember to save changes.');
  };

  const handleRemoveBrand = (categoryId, brandToRemove) => {
    if (editingCategoryId === categoryId) {
      setEditForm(prev => ({
        ...prev,
        brands: prev.brands.filter(brand => brand !== brandToRemove)
      }));
      toast.info('Brand removed! Remember to save changes.');
    }
  };

  // UI Helpers
  const toggleCategoryExpansion = (categoryId) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId);
      } else {
        newSet.add(categoryId);
      }
      return newSet;
    });
  };

  const handleKeyPress = (e, action) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      action();
    }
  };

  const handleRefresh = () => {
    fetchCategories();
    fetchStats();
  };

  const handleClearSearch = () => {
    setSearchTerm('');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="xl" />
          <p className="mt-4 text-lg text-gray-600">Loading categories...</p>
        </div>
      </div>
    );
  }

  if (error && !allCategories.length) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-red-200 p-8 text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Data</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => fetchCategories()}
            className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors inline-flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 mb-4">
            Category Management
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Organize and manage your product categories and brands with ease
          </p>
          <div className="mt-4 flex justify-center">
            <button
              onClick={handleRefresh}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-white rounded-lg transition-all duration-200"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>
        </div>

        {/* Statistics */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard
              icon={Package}
              label="Total Categories"
              value={stats.totalCategories || 0}
              color="indigo"
            />
            <StatCard
              icon={CheckCircle}
              label="Active Categories"
              value={stats.activeCategories || 0}
              color="green"
            />
            <StatCard
              icon={Tag}
              label="Total Brands"
              value={stats.totalBrands || 0}
              color="blue"
            />
            <StatCard
              icon={BarChart3}
              label="Avg Brands/Category"
              value={stats.avgBrandsPerCategory || 0}
              color="purple"
            />
          </div>
        )}

        {/* Controls */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 mb-8">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <input
                type="text"
                placeholder="Search categories and brands..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
              {searchTerm && (
                <button
                  onClick={handleClearSearch}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              {searching && (
                <div className="absolute right-10 top-1/2 transform -translate-y-1/2">
                  <LoadingSpinner size="sm" />
                </div>
              )}
            </div>

            {/* Filters and Sort */}
            <div className="flex flex-wrap gap-4">
              <select
                value={filterActive}
                onChange={(e) => setFilterActive(e.target.value)}
                className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="all">All Categories</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </select>

              <select
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [field, order] = e.target.value.split('-');
                  setSortBy(field);
                  setSortOrder(order);
                }}
                className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="updatedAt-desc">Recently Updated</option>
                <option value="createdAt-desc">Recently Created</option>
                <option value="name-asc">Name A-Z</option>
                <option value="name-desc">Name Z-A</option>
                <option value="brandCount-desc">Most Brands</option>
                <option value="brandCount-asc">Least Brands</option>
              </select>
            </div>
          </div>
        </div>

        {/* Search Results Info */}
        <SearchInfo 
          searchTerm={debouncedSearchTerm} 
          totalResults={categories.length}
          isSearching={searching}
        />

        {/* Add New Category */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
            <Plus className="h-6 w-6 text-indigo-600" />
            Add New Category
          </h2>
          <div className="flex flex-col sm:flex-row gap-4">
            <input
              type="text"
              placeholder="Enter category name (e.g., Smartphones, Laptops)"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              onKeyPress={(e) => handleKeyPress(e, handleAddCategory)}
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
            <button
              onClick={handleAddCategory}
              disabled={!newCategory.trim()}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-3 rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl flex items-center gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="h-5 w-5" />
              Add Category
            </button>
          </div>
        </div>

        {/* Categories List */}
        <div className="space-y-6">
          {categories.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
              <EmptyState
                icon={searchTerm ? Search : Package}
                title={searchTerm ? "No Results Found" : "No Categories Found"}
                description={searchTerm 
                  ? `No categories or brands match "${searchTerm}". Try different keywords or clear the search.`
                  : "Get started by creating your first category."
                }
                onRetry={searchTerm ? handleClearSearch : handleRefresh}
              />
            </div>
          ) : (
            categories.map((category) => {
              const isEditing = editingCategoryId === category._id;
              const isExpanded = expandedCategories.has(category._id);
              const displayBrands = isEditing ? editForm.brands : (category.brands || []);

              return (
                <div
                  key={category._id}
                  className="bg-white rounded-2xl shadow-lg border border-gray-200 hover:shadow-xl transition-all duration-300 overflow-hidden"
                >
                  {/* Category Header */}
                  <div className="p-6 border-b border-gray-100">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editForm.name}
                            onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                            className="text-2xl font-bold py-2 px-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent flex-1"
                          />
                        ) : (
                          <h2 className="text-2xl font-bold text-gray-900">{category.name}</h2>
                        )}
                        
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 text-xs font-medium rounded-full bg-indigo-100 text-indigo-800">
                            {displayBrands.length} brands
                          </span>
                          {category.isActive ? (
                            <span className="px-3 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                              Active
                            </span>
                          ) : (
                            <span className="px-3 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">
                              Inactive
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isEditing ? (
                          <>
                            <button
                              onClick={handleSaveEdit}
                              className="p-2 text-green-600 hover:text-green-800 hover:bg-green-50 rounded-lg transition-all"
                              title="Save changes"
                              aria-label="Save changes"
                            >
                              <Save className="h-5 w-5" />
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-all"
                              title="Cancel editing"
                              aria-label="Cancel editing"
                            >
                              <X className="h-5 w-5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleStartEditing(category)}
                              className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-all"
                              title="Edit category"
                              aria-label={`Edit ${category.name}`}
                            >
                              <Edit className="h-5 w-5" />
                            </button>
                            <button
                              onClick={() => handleOpenDeleteModal(category._id, category.name)}
                              className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-all"
                              title="Delete category"
                              aria-label={`Delete ${category.name}`}
                            >
                              <Trash2 className="h-5 w-5" />
                            </button>
                          </>
                        )}
                        
                        <button
                          onClick={() => toggleCategoryExpansion(category._id)}
                          className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-50 rounded-lg transition-all"
                          title={isExpanded ? "Collapse" : "Expand"}
                          aria-label={isExpanded ? `Collapse ${category.name}` : `Expand ${category.name}`}
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-5 w-5" />
                          ) : (
                            <ChevronDown className="h-5 w-5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Category Content */}
                  {isExpanded && (
                    <div className="p-6 space-y-6">
                      {/* Brands Display */}
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                          <Tag className="h-5 w-5 text-indigo-600" />
                          Brands ({displayBrands.length})
                        </h3>
                        
                        {displayBrands.length > 0 ? (
                          <div className="flex flex-wrap gap-3">
                            {displayBrands.map((brand, index) => (
                              <BrandTag
                                key={`${brand}-${index}`}
                                brand={brand}
                                onRemove={handleRemoveBrand}
                                isEditing={isEditing}
                                categoryId={category._id}
                              />
                            ))}
                          </div>
                        ) : (
                          <p className="text-gray-500 italic">No brands added yet</p>
                        )}
                      </div>

                      {/* Add Brand Form (only when editing) */}
                      {isEditing && (
                        <div className="border-t border-gray-100 pt-6">
                          <h3 className="text-lg font-semibold text-gray-900 mb-4">Add New Brand</h3>
                          <div className="flex flex-col sm:flex-row gap-4">
                            <input
                              type="text"
                              placeholder="Enter brand name"
                              value={newBrand}
                              onChange={(e) => setNewBrand(e.target.value)}
                              onKeyPress={(e) => handleKeyPress(e, handleAddBrand)}
                              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                            />
                            <button
                              onClick={handleAddBrand}
                              disabled={!newBrand.trim()}
                              className="bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-3 rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all duration-300 shadow-md hover:shadow-lg flex items-center gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Plus className="h-5 w-5" />
                              Add Brand
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Category Metadata */}
                      <div className="border-t border-gray-100 pt-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-gray-500">
                          <div>
                            <span className="font-medium">Created:</span> {' '}
                            {category.createdAt ? new Date(category.createdAt).toLocaleDateString() : 'Unknown'}
                          </div>
                          <div>
                            <span className="font-medium">Updated:</span> {' '}
                            {category.updatedAt ? new Date(category.updatedAt).toLocaleDateString() : 'Unknown'}
                          </div>
                          <div>
                            <span className="font-medium">Status:</span> {' '}
                            <span className={category.isActive ? 'text-green-600' : 'text-red-600'}>
                              {category.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                          <div>
                            <span className="font-medium">ID:</span> {' '}
                            <code className="bg-gray-100 px-1 py-0.5 rounded text-xs">{category._id}</code>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Delete Confirmation Modal */}
        <DeleteConfirmationModal
          isOpen={isDeleteModalOpen}
          onClose={handleCloseDeleteModal}
          onConfirm={handleDeleteCategory}
          categoryName={categoryToDelete.name}
        />

        {/* Results Summary */}
        {categories.length > 0 && (
          <div className="mt-8 text-center">
            <p className="text-sm text-gray-500">
              Showing {categories.length} of {allCategories.length} total categories
              {searchTerm && (
                <>
                  {' • '}
                  <button
                    onClick={handleClearSearch}
                    className="text-indigo-600 hover:text-indigo-800 underline"
                  >
                    Clear search
                  </button>
                </>
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageCategoriesBrands;