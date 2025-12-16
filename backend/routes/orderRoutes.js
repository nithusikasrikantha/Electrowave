const express = require('express');
const router = express.Router();
const { 
  createOrder, 
  getMyOrders, 
  getOrderById, 
  getAllOrders, 
  updateOrderStatus, 
  getMyOrdersCount, 
  cancelOrder,
  getSalesAnalytics
} = require('../controllers/orderController');
const { verifyToken } = require('../middleware/auth');

// Create order (requires authentication)
router.post('/', verifyToken, createOrder);

// Get current user's orders (requires authentication)
router.get('/myorders', verifyToken, getMyOrders);

// Get current user's order count (requires authentication)
router.get('/count', verifyToken, getMyOrdersCount);

// Get sales analytics with proper revenue recognition (public for dashboard)
router.get('/analytics/sales', getSalesAnalytics);

// Get specific order by ID (requires authentication)
router.get('/:id', verifyToken, getOrderById);

// Get all orders (public for admin dashboard)
router.get('/', getAllOrders);

// Update order status (public for admin operations)
router.put('/:id', updateOrderStatus);

// Cancel and delete order (requires authentication)
router.put('/:id/cancel', verifyToken, cancelOrder);

module.exports = router;