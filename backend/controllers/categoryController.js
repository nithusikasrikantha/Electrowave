const asyncHandler = require('express-async-handler');
const Category = require('../models/Category');
const { validationResult } = require('express-validator');

// @desc    Get all categories with optional filtering
// @route   GET /api/categories
// @access  Public
const getCategories = asyncHandler(async (req, res) => {
  try {
    const { 
      active, 
      search, 
      sortBy = 'updatedAt', 
      sortOrder = 'desc',
      page = 1,
      limit = 50
    } = req.query;

    // Build query
    let query = {};
    
    if (active !== undefined) {
      query.isActive = active === 'true';
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { brands: { $regex: search, $options: 'i' } }
      ];
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Execute query with pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [categories, total] = await Promise.all([
      Category.find(query)
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .select('-__v'),
      Category.countDocuments(query)
    ]);

    const totalPages = Math.ceil(total / parseInt(limit));

    res.status(200).json({
      success: true,
      data: categories,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalItems: total,
        hasNextPage: parseInt(page) < totalPages,
        hasPrevPage: parseInt(page) > 1
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching categories',
      error: error.message
    });
  }
});

// @desc    Get single category by ID or slug
// @route   GET /api/categories/:identifier
// @access  Public
const getCategory = asyncHandler(async (req, res) => {
  try {
    const { identifier } = req.params;
    
    // Try to find by ID first, then by slug
    let category = await Category.findById(identifier).select('-__v');
    
    if (!category) {
      category = await Category.findOne({ slug: identifier }).select('-__v');
    }

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    res.status(200).json({
      success: true,
      data: category
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching category',
      error: error.message
    });
  }
});

// @desc    Add new category
// @route   POST /api/categories
// @access  Public
const addCategory = asyncHandler(async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name, brands = [] } = req.body;

    // Check if category already exists (case-insensitive)
    const existingCategory = await Category.findOne({
      name: { $regex: new RegExp(`^${name}$`, 'i') }
    });

    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: 'Category with this name already exists'
      });
    }

    // Clean and deduplicate brands
    const cleanBrands = [...new Set(
      brands
        .filter(brand => brand && typeof brand === 'string' && brand.trim())
        .map(brand => brand.trim())
    )];

    const category = await Category.create({
      name: name.trim(),
      brands: cleanBrands
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message
      }));
      
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error creating category',
      error: error.message
    });
  }
});

// @desc    Update category
// @route   PUT /api/categories/:id
// @access  Public
const updateCategory = asyncHandler(async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const { name, brands, isActive } = req.body;

    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Check for duplicate name (excluding current category)
    if (name && name !== category.name) {
      const existingCategory = await Category.findOne({
        name: { $regex: new RegExp(`^${name}$`, 'i') },
        _id: { $ne: id }
      });

      if (existingCategory) {
        return res.status(409).json({
          success: false,
          message: 'Category with this name already exists'
        });
      }
      category.name = name.trim();
    }

    if (brands !== undefined) {
      // Clean and deduplicate brands
      const cleanBrands = [...new Set(
        brands
          .filter(brand => brand && typeof brand === 'string' && brand.trim())
          .map(brand => brand.trim())
      )];
      category.brands = cleanBrands;
    }

    if (isActive !== undefined) {
      category.isActive = Boolean(isActive);
    }

    const updatedCategory = await category.save();

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: updatedCategory
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message
      }));
      
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error updating category',
      error: error.message
    });
  }
});

// @desc    Delete category
// @route   DELETE /api/categories/:id
// @access  Public
const deleteCategory = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;

    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    await Category.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
      data: { deletedId: id }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting category',
      error: error.message
    });
  }
});

// @desc    Add brand to category
// @route   POST /api/categories/:id/brands
// @access  Public
const addBrandToCategory = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const { brand } = req.body;

    if (!brand || typeof brand !== 'string' || !brand.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Brand name is required'
      });
    }

    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    const trimmedBrand = brand.trim();
    
    if (category.brands.includes(trimmedBrand)) {
      return res.status(409).json({
        success: false,
        message: 'Brand already exists in this category'
      });
    }

    category.brands.push(trimmedBrand);
    const updatedCategory = await category.save();

    res.status(200).json({
      success: true,
      message: 'Brand added successfully',
      data: updatedCategory
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding brand',
      error: error.message
    });
  }
});

// @desc    Remove brand from category
// @route   DELETE /api/categories/:id/brands/:brandName
// @access  Public
const removeBrandFromCategory = asyncHandler(async (req, res) => {
  try {
    const { id, brandName } = req.params;

    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    const decodedBrandName = decodeURIComponent(brandName);
    
    if (!category.brands.includes(decodedBrandName)) {
      return res.status(404).json({
        success: false,
        message: 'Brand not found in this category'
      });
    }

    category.brands = category.brands.filter(brand => brand !== decodedBrandName);
    const updatedCategory = await category.save();

    res.status(200).json({
      success: true,
      message: 'Brand removed successfully',
      data: updatedCategory
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error removing brand',
      error: error.message
    });
  }
});

// @desc    Get categories statistics
// @route   GET /api/categories/stats
// @access  Public
const getCategoriesStats = asyncHandler(async (req, res) => {
  try {
    const stats = await Category.aggregate([
      {
        $group: {
          _id: null,
          totalCategories: { $sum: 1 },
          activeCategories: {
            $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
          },
          totalBrands: { $sum: { $size: '$brands' } },
          avgBrandsPerCategory: { $avg: { $size: '$brands' } }
        }
      },
      {
        $project: {
          _id: 0,
          totalCategories: 1,
          activeCategories: 1,
          inactiveCategories: { $subtract: ['$totalCategories', '$activeCategories'] },
          totalBrands: 1,
          avgBrandsPerCategory: { $round: ['$avgBrandsPerCategory', 2] }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: stats[0] || {
        totalCategories: 0,
        activeCategories: 0,
        inactiveCategories: 0,
        totalBrands: 0,
        avgBrandsPerCategory: 0
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching statistics',
      error: error.message
    });
  }
});

module.exports = {
  getCategories,
  getCategory,
  addCategory,
  updateCategory,
  deleteCategory,
  addBrandToCategory,
  removeBrandFromCategory,
  getCategoriesStats
};