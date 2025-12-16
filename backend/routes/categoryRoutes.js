const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const {
  getCategories,
  getCategory,
  addCategory,
  updateCategory,
  deleteCategory,
  addBrandToCategory,
  removeBrandFromCategory,
  getCategoriesStats
} = require('../controllers/categoryController');

// Validation middleware
const validateCategory = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Category name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z0-9\s&-]+$/)
    .withMessage('Category name can only contain letters, numbers, spaces, & and -'),
  
  body('brands')
    .optional()
    .isArray()
    .withMessage('Brands must be an array'),
  
  body('brands.*')
    .optional()
    .trim()
    .isLength({ min: 1, max: 30 })
    .withMessage('Each brand name must be between 1 and 30 characters')
    .matches(/^[a-zA-Z0-9\s&.-]+$/)
    .withMessage('Brand names can only contain letters, numbers, spaces, &, . and -'),
  
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean value')
];

const validateUpdateCategory = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Category name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z0-9\s&-]+$/)
    .withMessage('Category name can only contain letters, numbers, spaces, & and -'),
  
  body('brands')
    .optional()
    .isArray()
    .withMessage('Brands must be an array'),
  
  body('brands.*')
    .optional()
    .trim()
    .isLength({ min: 1, max: 30 })
    .withMessage('Each brand name must be between 1 and 30 characters')
    .matches(/^[a-zA-Z0-9\s&.-]+$/)
    .withMessage('Brand names can only contain letters, numbers, spaces, &, . and -'),
  
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean value')
];

const validateBrand = [
  body('brand')
    .trim()
    .isLength({ min: 1, max: 30 })
    .withMessage('Brand name must be between 1 and 30 characters')
    .matches(/^[a-zA-Z0-9\s&.-]+$/)
    .withMessage('Brand name can only contain letters, numbers, spaces, &, . and -')
];

const validateMongoId = [
  param('id')
    .isMongoId()
    .withMessage('Invalid category ID format')
];

const validateQueryParams = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  query('sortBy')
    .optional()
    .isIn(['name', 'createdAt', 'updatedAt', 'brandCount'])
    .withMessage('SortBy must be one of: name, createdAt, updatedAt, brandCount'),
  
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('SortOrder must be either asc or desc'),
  
  query('active')
    .optional()
    .isBoolean()
    .withMessage('Active must be a boolean value')
];

// Routes

// GET /api/categories/stats - Must come before /:identifier route
router.get('/stats', getCategoriesStats);

// GET /api/categories - Get all categories with filtering and pagination
router.get('/', validateQueryParams, getCategories);

// GET /api/categories/:identifier - Get single category by ID or slug
router.get('/:identifier', getCategory);

// POST /api/categories - Create new category
router.post('/', validateCategory, addCategory);

// PUT /api/categories/:id - Update category
router.put('/:id', validateMongoId, validateUpdateCategory, updateCategory);

// DELETE /api/categories/:id - Delete category
router.delete('/:id', validateMongoId, deleteCategory);

// POST /api/categories/:id/brands - Add brand to category
router.post('/:id/brands', validateMongoId, validateBrand, addBrandToCategory);

// DELETE /api/categories/:id/brands/:brandName - Remove brand from category
router.delete('/:id/brands/:brandName', validateMongoId, removeBrandFromCategory);

module.exports = router;