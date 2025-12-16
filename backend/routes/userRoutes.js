const express = require('express');
const router = express.Router();
const { 
  registerUser, 
  loginUser, 
  editProfile, 
  deleteAccount, 
  getAllUsers, 
  getProfile,
  debugUsers 
} = require('../controllers/userController');
const { verifyToken } = require('../middleware/auth');

// Authentication routes
router.post('/register', registerUser);
router.post('/login', loginUser);

// Profile routes
router.get('/profile', verifyToken, getProfile);
router.put('/profile', verifyToken, editProfile);
router.delete('/account', verifyToken, deleteAccount);

// Admin routes
router.get('/users', getAllUsers); // You may want to add verifyToken and admin check here

// Debug route (remove in production)
router.get('/debug', debugUsers);

module.exports = router;