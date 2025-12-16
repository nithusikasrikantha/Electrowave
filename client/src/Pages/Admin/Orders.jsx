import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Tooltip } from "react-tooltip";
import {
  ShoppingBag,
  User,
  ChevronLeft,
  Calendar,
  MapPin,
  Package,
  DollarSign,
  Search,
  Filter,
  RefreshCw,
  Clock,
  Truck,
  CheckCircle,
  XCircle,
  Phone,
  Mail,
  Loader,
  CreditCard,
  Download,
  CalendarDays,
  Users,
  X,
  AlertCircle,
  Eye,
  Edit3,
} from "lucide-react";
import axios from "axios";
import OrderReport from "./OrderReport"; // Import the OrderReport component

function Orders() {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("All");
  const [customDateRange, setCustomDateRange] = useState({ start: "", end: "" });
  const [customerFilter, setCustomerFilter] = useState("All");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [expandedOrders, setExpandedOrders] = useState(new Set());

  const statusColors = {
    Pending: { bg: "bg-amber-100", text: "text-amber-800", border: "border-amber-200", icon: Clock },
    Shipped: { bg: "bg-blue-100", text: "text-blue-800", border: "border-blue-200", icon: Truck },
    Delivered: { bg: "bg-emerald-100", text: "text-emerald-800", border: "border-emerald-200", icon: CheckCircle },
    Cancelled: { bg: "bg-red-100", text: "text-red-800", border: "border-red-200", icon: XCircle },
  };

  const paymentColors = {
    card: { bg: "bg-blue-100", text: "text-blue-800", border: "border-blue-200", icon: CreditCard, label: "Card" },
    paypal: { bg: "bg-blue-100", text: "text-blue-800", border: "border-blue-200", icon: CreditCard, label: "PayPal" },
    apple: { bg: "bg-blue-100", text: "text-blue-800", border: "border-blue-200", icon: CreditCard, label: "Apple Pay" },
    cod: { bg: "bg-green-100", text: "text-green-800", border: "border-green-200", icon: Truck, label: "Cash on Delivery" },
  };

  // Helper function to safely get user display name from order's embedded userDetails
  const getUserDisplayName = (order) => {
    const userInfo = order?.userDetails;
    
    if (!userInfo) {
      console.warn('No userDetails found in order:', order._id);
      return "Unknown User";
    }
    
    const firstName = userInfo.firstName?.trim() || "";
    const lastName = userInfo.lastName?.trim() || "";
    
    if (firstName && lastName) {
      return `${firstName} ${lastName}`;
    } else if (firstName) {
      return firstName;
    } else if (lastName) {
      return lastName;
    } else if (userInfo.email) {
      return userInfo.email.split('@')[0];
    }
    
    return "Unknown User";
  };

  // Helper function to safely get user email from order's embedded userDetails
  const getUserEmail = (order) => {
    const userInfo = order?.userDetails;
    return userInfo?.email?.trim() || "Not provided";
  };

  // Helper function to safely get user phone from order's embedded userDetails
  const getUserPhone = (order) => {
    const userInfo = order?.userDetails;
    return userInfo?.phoneNumber?.trim() || "Not provided";
  };

  // Helper function to get user first name from order's embedded userDetails
  const getUserFirstName = (order) => {
    const userInfo = order?.userDetails;
    return userInfo?.firstName?.trim() || "Not provided";
  };

  // Helper function to get user last name from order's embedded userDetails
  const getUserLastName = (order) => {
    const userInfo = order?.userDetails;
    return userInfo?.lastName?.trim() || "Not provided";
  };

  // Helper function to get shipping address from order
  const getShippingAddress = (order) => {
    return order?.shippingAddress?.trim() || "No address provided";
  };

  // Helper function to validate order data
  const validateOrderData = (order) => {
    const issues = [];
    
    if (!order.userDetails) {
      issues.push("Missing user details");
    } else {
      if (!order.userDetails.firstName) issues.push("Missing first name");
      if (!order.userDetails.lastName) issues.push("Missing last name");
      if (!order.userDetails.email) issues.push("Missing email");
    }
    
    if (!order.items || order.items.length === 0) {
      issues.push("No items in order");
    }
    
    if (!order.shippingAddress) {
      issues.push("Missing shipping address");
    }
    
    return issues;
  };

  // Get unique customers for filter dropdown using embedded userDetails
  const uniqueCustomers = useMemo(() => {
    const customers = orders.reduce((acc, order) => {
      const userInfo = order?.userDetails;
      
      if (userInfo && userInfo.email) {
        const customerName = getUserDisplayName(order);
        const customerId = userInfo.email; // Use email as unique identifier
        const customerEmail = getUserEmail(order);
        
        if (!acc.find(c => c.id === customerId)) {
          acc.push({
            id: customerId,
            name: customerName,
            email: customerEmail,
            orderCount: orders.filter(o => o?.userDetails?.email === userInfo.email).length
          });
        }
      }
      return acc;
    }, []);
    return customers.sort((a, b) => b.orderCount - a.orderCount);
  }, [orders]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");
      
      const response = await axios.get("http://localhost:5000/api/orders");
      
      console.log('Fetched orders:', response.data);
      
      // Validate and filter orders
      const validOrders = response.data.filter(order => {
        const issues = validateOrderData(order);
        if (issues.length > 0) {
          console.warn(`Order ${order._id} has issues:`, issues);
          return false;
        }
        return true;
      });
      
      console.log(`${validOrders.length} valid orders out of ${response.data.length} total`);
      
      setOrders(validOrders);
      setFilteredOrders(validOrders);
    } catch (err) {
      console.error("Error fetching orders:", err);
      setError(err.response?.data?.message || "Failed to load orders. Please ensure the server is running and try again.");
    } finally {
      setLoading(false);
    }
  };

  // Date filtering logic
  const filterByDate = (order, dateFilter, customDateRange) => {
    const orderDate = new Date(order.createdAt || Date.now());
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    switch (dateFilter) {
      case "Today":
        const startOfToday = new Date(today);
        startOfToday.setHours(0, 0, 0, 0);
        return orderDate >= startOfToday && orderDate <= today;
      
      case "Yesterday":
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        yesterday.setHours(0, 0, 0, 0);
        const endOfYesterday = new Date(yesterday);
        endOfYesterday.setHours(23, 59, 59, 999);
        return orderDate >= yesterday && orderDate <= endOfYesterday;
      
      case "This Week":
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());
        startOfWeek.setHours(0, 0, 0, 0);
        return orderDate >= startOfWeek && orderDate <= today;
      
      case "Last Week":
        const lastWeekStart = new Date(today);
        lastWeekStart.setDate(today.getDate() - today.getDay() - 7);
        lastWeekStart.setHours(0, 0, 0, 0);
        const lastWeekEnd = new Date(lastWeekStart);
        lastWeekEnd.setDate(lastWeekStart.getDate() + 6);
        lastWeekEnd.setHours(23, 59, 59, 999);
        return orderDate >= lastWeekStart && orderDate <= lastWeekEnd;
      
      case "This Month":
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        return orderDate >= startOfMonth && orderDate <= today;
      
      case "Last Month":
        const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0, 23, 59, 59, 999);
        return orderDate >= lastMonthStart && orderDate <= lastMonthEnd;
      
      case "Last 3 Months":
        const threeMonthsAgo = new Date(today);
        threeMonthsAgo.setMonth(today.getMonth() - 3);
        threeMonthsAgo.setHours(0, 0, 0, 0);
        return orderDate >= threeMonthsAgo && orderDate <= today;
      
      case "Custom":
        if (customDateRange.start && customDateRange.end) {
          const startDate = new Date(customDateRange.start);
          startDate.setHours(0, 0, 0, 0);
          const endDate = new Date(customDateRange.end);
          endDate.setHours(23, 59, 59, 999);
          return orderDate >= startDate && orderDate <= endDate;
        }
        return true;
      
      default:
        return true;
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    let filtered = orders;

    // Filter by search term using embedded userDetails
    if (searchTerm) {
      filtered = filtered.filter(order => {
        const orderId = order._id?.toLowerCase() || "";
        const customerName = getUserDisplayName(order).toLowerCase();
        const customerEmail = getUserEmail(order).toLowerCase();
        const firstName = getUserFirstName(order).toLowerCase();
        const lastName = getUserLastName(order).toLowerCase();
        const searchLower = searchTerm.toLowerCase();
        
        return orderId.includes(searchLower) || 
               customerName.includes(searchLower) || 
               customerEmail.includes(searchLower) ||
               firstName.includes(searchLower) ||
               lastName.includes(searchLower);
      });
    }

    // Filter by status
    if (statusFilter !== "All") {
      filtered = filtered.filter(order => (order.orderStatus || "Pending") === statusFilter);
    }

    // Filter by payment method
    if (paymentFilter !== "All") {
      filtered = filtered.filter(order => order.paymentMethod === paymentFilter);
    }

    // Filter by date
    if (dateFilter !== "All") {
      filtered = filtered.filter(order => filterByDate(order, dateFilter, customDateRange));
    }

    // Filter by customer using embedded userDetails
    if (customerFilter !== "All") {
      filtered = filtered.filter(order => {
        return order?.userDetails?.email === customerFilter;
      });
    }

    setFilteredOrders(filtered);
  }, [orders, searchTerm, statusFilter, paymentFilter, dateFilter, customDateRange, customerFilter]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      setUpdating(true);
      const response = await axios.put(
        `http://localhost:5000/api/orders/${orderId}`,
        { status: newStatus }
      );
      
      setOrders(orders.map(order =>
        order._id === orderId 
          ? { ...order, orderStatus: newStatus, paymentStatus: response.data.paymentStatus } 
          : order
      ));
    } catch (err) {
      console.error("Error updating order status:", err);
      setError(err.response?.data?.message || "Failed to update order status. Please try again.");
      setTimeout(() => setError(""), 5000);
    } finally {
      setUpdating(false);
    }
  };

  const calculateOrderTotal = (order) => {
    return order.totalAmount || 0;
  };

  const calculateSubtotal = (order) => {
    return order.items?.reduce((sum, item) => sum + (item.price * item.quantity), 0) || 0;
  };

  const getOrderSummary = useMemo(() => {
    const total = filteredOrders.length;
    const pending = filteredOrders.filter(o => (o.orderStatus || "Pending") === "Pending").length;
    const shipped = filteredOrders.filter(o => o.orderStatus === "Shipped").length;
    const delivered = filteredOrders.filter(o => o.orderStatus === "Delivered").length;
    const cancelled = filteredOrders.filter(o => o.orderStatus === "Cancelled").length;
    const card = filteredOrders.filter(o => ['card', 'paypal', 'apple'].includes(o.paymentMethod)).length;
    const cod = filteredOrders.filter(o => o.paymentMethod === 'cod').length;
    const totalRevenue = filteredOrders.reduce((sum, order) => sum + calculateOrderTotal(order), 0);

    return { total, pending, shipped, delivered, cancelled, card, cod, totalRevenue };
  }, [filteredOrders]);

  const clearAllFilters = () => {
    setSearchTerm("");
    setStatusFilter("All");
    setPaymentFilter("All");
    setDateFilter("All");
    setCustomDateRange({ start: "", end: "" });
    setCustomerFilter("All");
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (searchTerm) count++;
    if (statusFilter !== "All") count++;
    if (paymentFilter !== "All") count++;
    if (dateFilter !== "All") count++;
    if (customerFilter !== "All") count++;
    return count;
  }, [searchTerm, statusFilter, paymentFilter, dateFilter, customerFilter]);

  const toggleOrderExpansion = (orderId) => {
    const newExpanded = new Set(expandedOrders);
    if (newExpanded.has(orderId)) {
      newExpanded.delete(orderId);
    } else {
      newExpanded.add(orderId);
    }
    setExpandedOrders(newExpanded);
  };

  const StatusBadge = ({ status }) => {
    const statusInfo = statusColors[status] || statusColors.Pending;
    const IconComponent = statusInfo.icon;

    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${statusInfo.bg} ${statusInfo.text} ${statusInfo.border} border`}>
        <IconComponent className="h-3.5 w-3.5" />
        {status}
      </span>
    );
  };

  const PaymentBadge = ({ paymentMethod, paymentStatus }) => {
    const paymentInfo = paymentColors[paymentMethod] || paymentColors.card;
    const IconComponent = paymentInfo.icon;

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${paymentInfo.bg} ${paymentInfo.text} ${paymentInfo.border} border`}
        data-tooltip-id={`payment-tooltip-${paymentMethod}`}
        data-tooltip-content={paymentMethod === 'cod' ? 'Payment due on delivery' : 'Payment processed via card or digital wallet'}
      >
        <IconComponent className="h-3.5 w-3.5" />
        {paymentInfo.label} ({paymentStatus})
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Loader className="w-12 h-12 animate-spin text-blue-500 mx-auto mb-4" />
            <p className="text-gray-600 text-lg">Loading orders...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50">
      {/* Error Banner */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="bg-red-50 border border-red-200 px-4 py-3 text-red-800 text-center"
          >
            <div className="flex items-center justify-center gap-2">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
              <button 
                onClick={() => setError("")}
                className="ml-4 hover:bg-red-100 rounded p-1"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link
            to="/dashboard"
            className="p-3 hover:bg-white/80 rounded-xl transition-all duration-200 shadow-sm border border-white/50"
          >
            <ChevronLeft className="h-6 w-6 text-slate-600" />
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg">
                <ShoppingBag className="h-8 w-8 text-white" />
              </div>
              <h1 className="text-4xl font-bold text-slate-900">Orders Management</h1>
            </div>
            <p className="text-slate-600">Monitor and manage all customer orders efficiently</p>
          </div>
          {/* Add the OrderReport component here */}
          <div className="hidden md:block">
            <OrderReport orders={filteredOrders} />
          </div>
        </div>

        {/* Summary Cards */}
        <motion.div
          className="grid grid-cols-2 md:grid-cols-7 gap-4 mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="bg-white rounded-xl shadow-sm border border-white/50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Orders</p>
                <p className="text-2xl font-bold text-slate-900">{getOrderSummary.total}</p>
              </div>
              <Package className="h-8 w-8 text-slate-400" />
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-white/50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-600">Revenue</p>
                <p className="text-2xl font-bold text-purple-700">${getOrderSummary.totalRevenue.toFixed(0)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-purple-400" />
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-white/50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-amber-600">Pending</p>
                <p className="text-2xl font-bold text-amber-700">{getOrderSummary.pending}</p>
              </div>
              <Clock className="h-8 w-8 text-amber-400" />
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-white/50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">Shipped</p>
                <p className="text-2xl font-bold text-blue-700">{getOrderSummary.shipped}</p>
              </div>
              <Truck className="h-8 w-8 text-blue-400" />
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-white/50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-emerald-600">Delivered</p>
                <p className="text-2xl font-bold text-emerald-700">{getOrderSummary.delivered}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-emerald-400" />
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-white/50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-red-600">Cancelled</p>
                <p className="text-2xl font-bold text-red-700">{getOrderSummary.cancelled}</p>
              </div>
              <XCircle className="h-8 w-8 text-red-400" />
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-white/50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">Card / COD</p>
                <p className="text-2xl font-bold text-blue-700">{`${getOrderSummary.card} / ${getOrderSummary.cod}`}</p>
              </div>
              <CreditCard className="h-8 w-8 text-blue-400" />
            </div>
          </div>
        </motion.div>

        {/* Filters and Search */}
        <motion.div
          className="bg-white rounded-xl shadow-sm border border-white/50 p-6 mb-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          {/* Main Filter Row */}
          <div className="flex flex-col lg:flex-row gap-4 mb-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by order ID, customer name, or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="flex gap-3 flex-wrap">
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="pl-10 pr-8 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white appearance-none min-w-[120px]"
                >
                  <option value="All">All Status</option>
                  <option value="Pending">Pending</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
              <button
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                className={`px-4 py-3 rounded-lg transition-all duration-200 flex items-center gap-2 relative ${
                  showAdvancedFilters 
                    ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <Filter className="h-5 w-5" />
                Advanced
                {activeFiltersCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {activeFiltersCount}
                  </span>
                )}
              </button>
              <button
                onClick={fetchOrders}
                className="px-4 py-3 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-2"
                disabled={updating}
              >
                <RefreshCw className={`h-5 w-5 ${updating ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              {/* Mobile OrderReport button */}
              <div className="md:hidden">
                <OrderReport orders={filteredOrders} />
              </div>
            </div>
          </div>

          {/* Advanced Filters */}
          <AnimatePresence>
            {showAdvancedFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="border-t border-slate-200 pt-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Payment Filter */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                      <CreditCard className="h-4 w-4" />
                      Payment Method
                    </label>
                    <select
                      value={paymentFilter}
                      onChange={(e) => setPaymentFilter(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
                    >
                      <option value="All">All Payments</option>
                      <option value="card">Card</option>
                      <option value="paypal">PayPal</option>
                      <option value="apple">Apple Pay</option>
                      <option value="cod">Cash on Delivery</option>
                    </select>
                  </div>

                  {/* Date Filter */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                      <CalendarDays className="h-4 w-4" />
                      Date Range
                    </label>
                    <select
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
                    >
                      <option value="All">All Time</option>
                      <option value="Today">Today</option>
                      <option value="Yesterday">Yesterday</option>
                      <option value="This Week">This Week</option>
                      <option value="Last Week">Last Week</option>
                      <option value="This Month">This Month</option>
                      <option value="Last Month">Last Month</option>
                      <option value="Last 3 Months">Last 3 Months</option>
                      <option value="Custom">Custom Range</option>
                    </select>
                  </div>

                  {/* Customer Filter */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Customer
                    </label>
                    <select
                      value={customerFilter}
                      onChange={(e) => setCustomerFilter(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
                    >
                      <option value="All">All Customers</option>
                      {uniqueCustomers.map((customer) => (
                        <option key={customer.id} value={customer.id}>
                          {customer.name} ({customer.orderCount} orders)
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Clear Filters */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Actions</label>
                    <button
                      onClick={clearAllFilters}
                      disabled={activeFiltersCount === 0}
                      className="w-full px-3 py-2 bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 text-sm"
                    >
                      <X className="h-4 w-4" />
                      Clear Filters ({activeFiltersCount})
                    </button>
                  </div>
                </div>

                {/* Custom Date Range */}
                {dateFilter === "Custom" && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 p-4 bg-slate-50 rounded-lg"
                  >
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">Start Date</label>
                      <input
                        type="date"
                        value={customDateRange.start}
                        onChange={(e) => setCustomDateRange(prev => ({ ...prev, start: e.target.value }))}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">End Date</label>
                      <input
                        type="date"
                        value={customDateRange.end}
                        onChange={(e) => setCustomDateRange(prev => ({ ...prev, end: e.target.value }))}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm"
                      />
                    </div>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Active Filters Display */}
        {activeFiltersCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-medium text-blue-900">Active Filters</h4>
                <span className="text-xs text-blue-700 bg-blue-100 px-2 py-1 rounded-full">
                  {filteredOrders.length} of {orders.length} orders
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {searchTerm && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-white text-blue-800 text-sm rounded-full border border-blue-200">
                    Search: "{searchTerm}"
                    <button
                      onClick={() => setSearchTerm("")}
                      className="ml-1 hover:bg-blue-100 rounded-full p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {statusFilter !== "All" && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-white text-blue-800 text-sm rounded-full border border-blue-200">
                    Status: {statusFilter}
                    <button
                      onClick={() => setStatusFilter("All")}
                      className="ml-1 hover:bg-blue-100 rounded-full p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {paymentFilter !== "All" && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-white text-blue-800 text-sm rounded-full border border-blue-200">
                    Payment: {paymentColors[paymentFilter]?.label || paymentFilter}
                    <button
                      onClick={() => setPaymentFilter("All")}
                      className="ml-1 hover:bg-blue-100 rounded-full p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {dateFilter !== "All" && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-white text-blue-800 text-sm rounded-full border border-blue-200">
                    Date: {dateFilter}
                    {dateFilter === "Custom" && customDateRange.start && customDateRange.end && 
                      ` (${new Date(customDateRange.start).toLocaleDateString()} - ${new Date(customDateRange.end).toLocaleDateString()})`
                    }
                    <button
                      onClick={() => {
                        setDateFilter("All");
                        setCustomDateRange({ start: "", end: "" });
                      }}
                      className="ml-1 hover:bg-blue-100 rounded-full p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {customerFilter !== "All" && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-white text-blue-800 text-sm rounded-full border border-blue-200">
                    Customer: {uniqueCustomers.find(c => c.id === customerFilter)?.name || "Unknown"}
                    <button
                      onClick={() => setCustomerFilter("All")}
                      className="ml-1 hover:bg-blue-100 rounded-full p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* Orders List */}
        <motion.div
          className="bg-white rounded-xl shadow-sm border border-white/50"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          {filteredOrders.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShoppingBag className="h-10 w-10 text-slate-400" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">
                {orders.length === 0 ? "No Orders Found" : "No Matching Orders"}
              </h3>
              <p className="text-slate-600 mb-4">
                {orders.length === 0
                  ? "There are currently no orders to display."
                  : "Try adjusting your search or filter criteria."}
              </p>
              {activeFiltersCount > 0 && (
                <button
                  onClick={clearAllFilters}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              <AnimatePresence>
                {filteredOrders.map((order, index) => (
                  <motion.div
                    key={order._id}
                    className="p-6 hover:bg-slate-50/50 transition-colors"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                  >
                    {/* Order Header */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">
                          #{index + 1}
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-slate-900">
                            Order ID: {order._id.slice(-8)}
                          </h3>
                          <div className="flex items-center gap-4 text-sm text-slate-600 mt-1">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {new Date(order.createdAt || Date.now()).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                            <span className="flex items-center gap-1">
                              <DollarSign className="h-4 w-4" />
                              ${calculateOrderTotal(order).toFixed(2)}
                            </span>
                            <span className="flex items-center gap-1">
                              <User className="h-4 w-4" />
                              {getUserDisplayName(order)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={order.orderStatus || "Pending"} />
                        <PaymentBadge paymentMethod={order.paymentMethod} paymentStatus={order.paymentStatus} />
                        <button
                          onClick={() => toggleOrderExpansion(order._id)}
                          className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                          title={expandedOrders.has(order._id) ? "Collapse details" : "Expand details"}
                        >
                          <Eye className="h-5 w-5 text-slate-600" />
                        </button>
                      </div>
                    </div>

                    {/* Order Management Row */}
                    <div className="flex items-center justify-between mb-4 p-3 bg-slate-50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Edit3 className="h-4 w-4 text-slate-600" />
                        <span className="text-sm font-medium text-slate-700">Update Status:</span>
                      </div>
                      <select
                        value={order.orderStatus || "Pending"}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                        disabled={updating}
                        className="px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm disabled:opacity-50 min-w-[140px]"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Shipped">Shipped</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>

                    {/* Expanded Details */}
                    <AnimatePresence>
                      {expandedOrders.has(order._id) && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3 }}
                          className="border-t border-slate-200 pt-6"
                        >
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Customer Information */}
                            <div className="space-y-4">
                              <div className="flex items-center gap-2 mb-3">
                                <User className="h-5 w-5 text-slate-400" />
                                <h4 className="font-semibold text-slate-900">Customer Details</h4>
                              </div>
                              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 space-y-3">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">First Name</p>
                                    <p className="text-sm font-medium text-slate-900">{getUserFirstName(order)}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Last Name</p>
                                    <p className="text-sm font-medium text-slate-900">{getUserLastName(order)}</p>
                                  </div>
                                </div>
                                <div>
                                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Email Address</p>
                                  <p className="text-sm text-slate-700 flex items-center gap-2">
                                    <Mail className="h-4 w-4 text-slate-400" />
                                    {getUserEmail(order)}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Phone Number</p>
                                  <p className="text-sm text-slate-700 flex items-center gap-2">
                                    <Phone className="h-4 w-4 text-slate-400" />
                                    {getUserPhone(order)}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 mb-3">
                                <MapPin className="h-5 w-5 text-slate-400" />
                                <h4 className="font-semibold text-slate-900">Shipping Address</h4>
                              </div>
                              <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4">
                                <p className="text-sm text-slate-700 leading-relaxed">{getShippingAddress(order)}</p>
                              </div>
                            </div>

                            {/* Order Items and Summary */}
                            <div className="space-y-4">
                              <div className="flex items-center gap-2 mb-3">
                                <Package className="h-5 w-5 text-slate-400" />
                                <h4 className="font-semibold text-slate-900">Order Items</h4>
                              </div>
                              <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg p-4">
                                <div className="space-y-3 mb-4">
                                  {order.items && order.items.length > 0 ? order.items.map((item, itemIndex) => (
                                    <div
                                      key={itemIndex}
                                      className="flex justify-between items-center p-3 bg-white rounded-lg shadow-sm border border-white/50"
                                    >
                                      <div className="flex-1">
                                        <p className="font-medium text-slate-900">
                                          {item.product ? item.product.productName : "Product Unavailable"}
                                        </p>
                                        <div className="flex items-center gap-4 mt-1">
                                          <span className="text-sm text-slate-600">Qty: {item.quantity || 0}</span>
                                          <span className="text-sm text-slate-600">Unit: ${(item.price || 0).toFixed(2)}</span>
                                        </div>
                                      </div>
                                      <div className="text-right">
                                        <p className="font-bold text-slate-900">
                                          ${((item.price || 0) * (item.quantity || 0)).toFixed(2)}
                                        </p>
                                      </div>
                                    </div>
                                  )) : (
                                    <div className="text-center py-8">
                                      <Package className="h-12 w-12 text-slate-300 mx-auto mb-2" />
                                      <p className="text-sm text-slate-500 italic">No items found in this order</p>
                                    </div>
                                  )}
                                </div>

                                {/* Order Summary */}
                                <div className="border-t border-slate-200 pt-4">
                                  <div className="bg-white rounded-lg p-4 space-y-3">
                                    <div className="flex justify-between text-sm">
                                      <span className="text-slate-600">Subtotal</span>
                                      <span className="text-slate-900 font-medium">
                                        ${calculateSubtotal(order).toFixed(2)}
                                      </span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                      <span className="text-slate-600">Shipping</span>
                                      <span className="text-slate-900 font-medium">
                                        {calculateSubtotal(order) > 99 ? "Free" : "$15.00"}
                                      </span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                      <span className="text-slate-600">Tax (8%)</span>
                                      <span className="text-slate-900 font-medium">
                                        ${(calculateSubtotal(order) * 0.08).toFixed(2)}
                                      </span>
                                    </div>
                                    <div className="flex justify-between text-lg font-bold pt-3 border-t border-slate-200">
                                      <span className="text-slate-900">Total</span>
                                      <span className="text-slate-900">${calculateOrderTotal(order).toFixed(2)}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Order Timeline */}
                          <div className="mt-6 pt-6 border-t border-slate-200">
                            <div className="flex items-center gap-2 mb-4">
                              <Clock className="h-5 w-5 text-slate-400" />
                              <h4 className="font-semibold text-slate-900">Order Timeline</h4>
                            </div>
                            <div className="bg-slate-50 rounded-lg p-4">
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-slate-600">Created</span>
                                <span className="text-slate-900">
                                  {new Date(order.createdAt).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </span>
                              </div>
                              {order.updatedAt && order.updatedAt !== order.createdAt && (
                                <div className="flex items-center justify-between text-sm mt-2 pt-2 border-t border-slate-200">
                                  <span className="text-slate-600">Last Updated</span>
                                  <span className="text-slate-900">
                                    {new Date(order.updatedAt).toLocaleDateString('en-US', {
                                      year: 'numeric',
                                      month: 'short',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    
                    {/* Tooltips */}
                    <Tooltip id={`payment-tooltip-${order.paymentMethod}`} place="top" effect="solid" />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

export default Orders;