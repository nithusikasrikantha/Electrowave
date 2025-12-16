const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

// Configure Multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../Uploads/profilePictures');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only JPEG, JPG, and PNG files are allowed'));
  },
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
}).single('profilePicture');

// Initialize static admin user - ENHANCED VERSION
const initializeAdmin = async () => {
  try {
    console.log('🔄 Initializing admin user...');
    
    const adminEmail = 'admin@gmail.com';
    const adminPassword = 'admin@1234';
    
    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: adminEmail });
    console.log('🔍 Checking existing admin:', existingAdmin ? 'Found' : 'Not found');
    
    if (!existingAdmin) {
      console.log('🔨 Creating new admin user...');
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      
      const newAdmin = await User.create({
        firstName: 'Admin',
        lastName: 'User',
        email: adminEmail,
        password: hashedPassword,
        role: 'admin',
      });
      
      console.log('✅ Admin user created successfully:', {
        id: newAdmin._id,
        email: newAdmin.email,
        role: newAdmin.role,
        createdAt: newAdmin.createdAt
      });
      
      // Verify the admin was created by trying to find it again
      const verifyAdmin = await User.findOne({ email: adminEmail });
      console.log('🔍 Verification - Admin found after creation:', verifyAdmin ? 'Yes' : 'No');
      
      if (verifyAdmin) {
        console.log('📋 Admin details:', {
          id: verifyAdmin._id,
          email: verifyAdmin.email,
          role: verifyAdmin.role,
          hasPassword: !!verifyAdmin.password
        });
      }
    } else {
      console.log('ℹ️ Admin user already exists:', {
        id: existingAdmin._id,
        email: existingAdmin.email,
        role: existingAdmin.role
      });
    }
    
    // Always verify admin exists after initialization
    const finalCheck = await User.findOne({ email: adminEmail });
    console.log('🎯 Final admin check:', finalCheck ? 'EXISTS' : 'NOT FOUND');
    
    // List all users for debugging
    const allUsers = await User.find({}).select('email role createdAt');
    console.log('👥 All users in database:', allUsers.map(u => ({
      email: u.email,
      role: u.role,
      createdAt: u.createdAt
    })));
    
  } catch (err) {
    console.error('❌ Admin initialization error:', err);
  }
};

// Call admin initialization
initializeAdmin();

// Register User
exports.registerUser = async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      firstName,
      lastName,
      email,
      password: hashedPassword,
    });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Login User - ENHANCED DEBUG VERSION
exports.loginUser = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    console.log('🔐 Login attempt:', { email, role, timestamp: new Date().toISOString() });

    // Debug: Check database connection
    try {
      const dbStats = await User.collection.stats();
      console.log('📊 Database stats:', { 
        count: dbStats.count,
        collection: User.collection.name 
      });
    } catch (dbError) {
      console.error('❌ Database connection error:', dbError.message);
    }

    // Debug: List all users
    try {
      const allUsers = await User.find({}).select('email role');
      console.log('👤 All users in DB:', allUsers.map(u => ({ email: u.email, role: u.role })));
    } catch (listError) {
      console.error('❌ Error listing users:', listError.message);
    }

    // Find user by email and include password
    console.log('🔍 Searching for user with email:', email);
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    
    if (!user) {
      console.log('❌ User not found with email:', email);
      
      // Additional debugging - try case-insensitive search
      const caseInsensitiveUser = await User.findOne({ 
        email: { $regex: new RegExp('^' + email.trim() + '$', 'i') } 
      }).select('+password');
      
      if (caseInsensitiveUser) {
        console.log('🔍 Found user with case-insensitive search:', caseInsensitiveUser.email);
      } else {
        console.log('❌ No user found even with case-insensitive search');
      }
      
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    console.log('✅ User found:', { 
      id: user._id,
      email: user.email, 
      role: user.role,
      hasPassword: !!user.password 
    });

    // Verify password
    console.log('🔑 Verifying password...');
    const isMatch = await bcrypt.compare(password, user.password);
    
    if (!isMatch) {
      console.log('❌ Password mismatch for user:', email);
      
      // Debug: Check if password was hashed correctly
      const testHash = await bcrypt.hash(password, 10);
      console.log('🧪 Test hash created, original hash exists:', {
        newHashLength: testHash.length,
        originalHashLength: user.password.length,
        passwordLength: password.length
      });
      
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    console.log('✅ Password verified for user:', email);

    // Role validation
    console.log('🎭 Validating role:', { requestedRole: role, userRole: user.role });
    
    if (role === 'admin') {
      if (user.role !== 'admin') {
        console.log('❌ Non-admin user trying to access admin role:', email);
        return res.status(403).json({ message: 'Access denied. You do not have admin privileges.' });
      }
    } else if (role === 'user') {
      console.log('ℹ️ User role selected for:', email);
    } else {
      console.log('❌ Invalid role provided:', role);
      return res.status(400).json({ message: 'Invalid role selected' });
    }

    console.log('✅ Role validation passed for:', email);

    // Generate token
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });

    console.log('🎫 Token generated for user:', email);

    res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
      },
    });

    console.log('✅ Login successful for:', email);

  } catch (error) {
    console.error('❌ Login error:', {
      message: error.message,
      stack: error.stack,
      name: error.name
    });
    res.status(500).json({ message: 'Internal server error. Please try again.' });
  }
};

// Debug endpoint to check users
exports.debugUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('email role createdAt');
    const adminUser = await User.findOne({ email: 'admin@gmail.com' }).select('+password');
    
    res.status(200).json({
      message: 'Debug info',
      totalUsers: users.length,
      users: users,
      adminExists: !!adminUser,
      adminDetails: adminUser ? {
        id: adminUser._id,
        email: adminUser.email,
        role: adminUser.role,
        hasPassword: !!adminUser.password,
        createdAt: adminUser.createdAt
      } : null
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Edit Profile
exports.editProfile = async (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ message: err.message });
    }
    try {
      const userId = req.user.id;
      const { firstName, lastName, email, phoneNumber, dateOfBirth, address, bio } = req.body;

      const updateData = {
        firstName,
        lastName,
        email,
        phoneNumber,
        dateOfBirth,
        address,
        bio,
      };

      if (req.file) {
        updateData.profilePicture = `/Uploads/profilePictures/${req.file.filename}`;
        const user = await User.findById(userId);
        if (user.profilePicture) {
          const oldPath = path.join(__dirname, '../', user.profilePicture);
          if (fs.existsSync(oldPath)) {
            fs.unlinkSync(oldPath);
          }
        }
      }

      const updatedUser = await User.findByIdAndUpdate(userId, updateData, {
        new: true,
        runValidators: true,
      });

      if (!updatedUser) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.status(200).json({
        message: 'Profile updated successfully',
        user: {
          id: updatedUser._id,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          email: updatedUser.email,
          phoneNumber: updatedUser.phoneNumber,
          dateOfBirth: updatedUser.dateOfBirth,
          address: updatedUser.address,
          bio: updatedUser.bio,
          profilePicture: updatedUser.profilePicture,
        },
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  });
};

// Delete Account
exports.deleteAccount = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.profilePicture) {
      const filePath = path.join(__dirname, '../', user.profilePicture);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await User.findByIdAndDelete(userId);

    res.status(200).json({ message: 'Account deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get Profile
exports.getProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(200).json({
      message: 'Profile retrieved successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        dateOfBirth: user.dateOfBirth,
        address: user.address,
        bio: user.bio,
        profilePicture: user.profilePicture,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get All Users
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.status(200).json({
      message: 'Users retrieved successfully',
      users: users.map(user => ({
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        dateOfBirth: user.dateOfBirth,
        address: user.address,
        bio: user.bio,
        profilePicture: user.profilePicture,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};