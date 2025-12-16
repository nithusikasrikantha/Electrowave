const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    unique: true,
    trim: true,
    minlength: [2, 'Category name must be at least 2 characters long'],
    maxlength: [50, 'Category name cannot exceed 50 characters'],
    validate: {
      validator: function(v) {
        return /^[a-zA-Z0-9\s&-]+$/.test(v);
      },
      message: 'Category name can only contain letters, numbers, spaces, & and -'
    }
  },
  brands: [{
    type: String,
    trim: true,
    minlength: [1, 'Brand name must be at least 1 character long'],
    maxlength: [30, 'Brand name cannot exceed 30 characters'],
    validate: {
      validator: function(v) {
        return /^[a-zA-Z0-9\s&.-]+$/.test(v);
      },
      message: 'Brand name can only contain letters, numbers, spaces, &, . and -'
    }
  }],
  slug: {
    type: String,
    unique: true,
    lowercase: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for brand count
categorySchema.virtual('brandCount').get(function() {
  return this.brands.length;
});

// Create slug from name before saving
categorySchema.pre('save', function(next) {
  if (this.isModified('name')) {
    this.slug = this.name.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }
  next();
});

// Remove duplicate brands before saving
categorySchema.pre('save', function(next) {
  if (this.isModified('brands')) {
    this.brands = [...new Set(this.brands.filter(brand => brand && brand.trim()))];
  }
  next();
});

// Index for better performance
categorySchema.index({ name: 1 });
categorySchema.index({ slug: 1 });
categorySchema.index({ isActive: 1 });
categorySchema.index({ createdAt: -1 });

// Instance method to add brand
categorySchema.methods.addBrand = function(brandName) {
  const trimmedBrand = brandName.trim();
  if (!this.brands.includes(trimmedBrand)) {
    this.brands.push(trimmedBrand);
  }
  return this.save();
};

// Instance method to remove brand
categorySchema.methods.removeBrand = function(brandName) {
  this.brands = this.brands.filter(brand => brand !== brandName);
  return this.save();
};

// Static method to find active categories
categorySchema.statics.findActive = function() {
  return this.find({ isActive: true }).sort({ updatedAt: -1 });
};

const Category = mongoose.model('Category', categorySchema);

module.exports = Category;