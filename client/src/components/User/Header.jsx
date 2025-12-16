import { useState, useEffect, useRef, memo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { currentUser } from "../../store/authSlice";
import {
  logout,
  setLoading as setAuthLoading,
  setError as setAuthError,
  setUser,
  clearError as clearAuthError,
} from "../../store/authSlice";
import {
  setError as setCartError,
  setCart,
  clearError as clearCartError,
} from "../../store/cartSlice";
import {
  ShoppingCart,
  Menu,
  Heart,
  UserPlus,
  Package,
  LogOut,
  Smartphone,
  Laptop,
  Headphones,
  Camera,
  Watch,
  Gamepad2,
  Bell,
  Gift,
  Zap,
  ChevronDown,
  User,
  Settings,
  AlertCircle,
} from "lucide-react";
import { Button } from "../../Pages/ui/Button";
import { Badge } from "../../Pages/ui/Badge";
import CategoryNav from "./CategoryNav";
import axios from "axios";

const API_URL = "http://localhost:5000/api/users";
const CART_API_URL = "http://localhost:5000/api/cart";

// Memoized CartBadge with elegant animations
const CartBadge = memo(({ cartCount }) => (
  <Link to="/cart" className="group">
    <Button 
      variant="ghost" 
      size="icon" 
      className="relative h-12 w-12 rounded-full hover:bg-blue-50 transition-all duration-200 group-hover:scale-105"
    >
      <ShoppingCart className="h-5 w-5 text-gray-700 group-hover:text-blue-600 transition-colors" />
      {cartCount > 0 && (
        <Badge className="absolute -top-1 -right-1 h-6 w-6 rounded-full p-0 flex items-center justify-center text-xs bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold shadow-lg animate-pulse">
          {cartCount > 99 ? '99+' : cartCount}
        </Badge>
      )}
    </Button>
  </Link>
));

// Navigation Links Component
const NavigationLinks = memo(() => {
  const location = useLocation();
  
  const navLinks = [
    { path: '/', label: 'Home' },
    { path: '/products', label: 'Products' },
    { path: '/categories', label: 'Categories' },
    { path: '/deals', label: 'Deals' },
    { path: '/support', label: 'Support' },
  ];
  
  return (
    <nav className="hidden lg:flex items-center space-x-1">
      {navLinks.map((link) => {
        const isActive = location.pathname === link.path;
        return (
          <Link
            key={link.path}
            to={link.path}
            className={`
              relative px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200
              hover:bg-gray-50 hover:text-blue-600 group
              ${isActive ? 'text-blue-600 bg-blue-50' : 'text-gray-700'}
            `}
          >
            {link.label}
            <div className={`
              absolute bottom-0 left-1/2 transform -translate-x-1/2 h-0.5 bg-blue-600 rounded-full transition-all duration-200
              ${isActive ? 'w-6' : 'w-0 group-hover:w-4'}
            `} />
          </Link>
        );
      })}
    </nav>
  );
});

// Notification Bell Component
const NotificationBell = memo(() => {
  const [hasNotifications, setHasNotifications] = useState(true);
  
  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative h-12 w-12 rounded-full hover:bg-orange-50 transition-all duration-200 hover:scale-105"
    >
      <Bell className="h-5 w-5 text-gray-700 hover:text-orange-600 transition-colors" />
      {hasNotifications && (
        <div className="absolute -top-1 -right-1 h-3 w-3 bg-gradient-to-r from-orange-400 to-red-500 rounded-full animate-bounce shadow-lg" />
      )}
    </Button>
  );
});

export function Header() {
  const {
    loading: authLoading,
    isAuthenticated,
    token,
    user: storeUser,
    error: authError,
  } = useSelector(
    (state) =>
      state.auth || {
        loading: false,
        isAuthenticated: false,
        token: null,
        user: null,
        error: null,
      }
  );
  const { totalQuantity: cartCount, error: cartError } = useSelector(
    (state) => state.cart || { totalQuantity: 0, error: null }
  );
  const currentUserData = useSelector(currentUser) || {};
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const profileMenuRef = useRef(null);
  const mobileMenuRef = useRef(null);

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setShowProfileMenu(false);
      }
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target)
      ) {
        setShowMobileMenu(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (isAuthenticated && !storeUser && token) {
      fetchProfile();
    }
  }, [isAuthenticated, token, storeUser]);

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchCart();
    } else {
      dispatch(setCart({ items: [] }));
    }
  }, [isAuthenticated, token]);

  const fetchProfile = async () => {
    dispatch(setAuthLoading(true));
    dispatch(clearAuthError());
    try {
      const response = await axios.get(`${API_URL}/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.data.user) {
        dispatch(setUser({ user: response.data.user, token }));
      } else {
        dispatch(setAuthError("No user data received from server"));
      }
    } catch (error) {
      dispatch(
        setAuthError(error.response?.data?.message || "Failed to fetch profile")
      );
      if (error.response?.status === 401) {
        dispatch(logout());
        navigate("/login");
      }
    } finally {
      dispatch(setAuthLoading(false));
    }
  };

  const fetchCart = async () => {
    try {
      const response = await axios.get(CART_API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      dispatch(setCart(response.data));
    } catch (error) {
      dispatch(
        setCartError(error.response?.data?.message || "Failed to fetch cart")
      );
      if (error.response?.status === 401) {
        dispatch(logout());
        navigate("/login");
      }
    }
  };

  const getInitials = (firstName, lastName) => {
    return `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase();
  };

  if (authError || cartError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded-xl text-center shadow-lg">
          <div className="text-red-500 mb-2">
            <AlertCircle className="h-6 w-6 mx-auto" />
          </div>
          <p className="font-medium">{authError || cartError}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Top promotional bar */}
      <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 text-white py-2 overflow-hidden relative">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse" />
        <div className="max-w-7xl mx-auto px-4 flex justify-between items-center text-sm relative z-10">
          <div className="flex items-center gap-2">
            <Gift className="h-4 w-4" />
            <span className="font-medium">Free shipping on orders over $99 • New Year Sale: Up to 50% off!</span>
          </div>
          <div className="hidden md:flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Bell className="h-4 w-4" />
              24/7 Customer Support
            </span>
            <span>|</span>
            <span>Track Your Order</span>
          </div>
        </div>
      </div>

      {/* Main header */}
      <header className={`
        bg-white sticky top-0 z-[1000] transition-all duration-300 ease-in-out
        ${scrolled ? 'shadow-lg border-b border-gray-100' : 'border-b border-gray-100'}
      `}>
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-6">
            {/* Logo */}
            <Link
              to="/"
              className="flex items-center gap-3 hover:opacity-80 transition-all duration-200 group"
            >
              <div className="relative w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg group-hover:shadow-xl transition-shadow">
                <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-white/20 to-transparent" />
                <Zap className="h-7 w-7 text-white relative z-10" />
              </div>
              <div>
                <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
                  ElectroWave
                </span>
                <div className="text-xs text-gray-500 font-medium">Premium Electronics</div>
              </div>
            </Link>

            {/* Navigation Links - Desktop */}
            <NavigationLinks />

            {/* Right Side Actions */}
            <div className="flex items-center gap-2">
              {/* Notifications */}
              {isAuthenticated && <NotificationBell />}

              {/* Authentication Section */}
              {!isAuthenticated ? (
                <Button
                  variant="outline"
                  className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:from-blue-700 hover:to-blue-800 border-0 rounded-full transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 font-medium"
                  onClick={() => navigate("/login")}
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Sign In</span>
                </Button>
              ) : (
                <>
                  {/* Profile Menu */}
                  <div className="relative" ref={profileMenuRef}>
                    <Button
                      variant="ghost"
                      className="flex items-center gap-2 px-3 py-2 h-auto rounded-full hover:bg-gray-50 transition-all duration-200 group"
                      onClick={() => setShowProfileMenu(!showProfileMenu)}
                    >
                      {currentUserData?.profilePicture ? (
                        <img
                          src={`http://localhost:5000${currentUserData.profilePicture}`}
                          alt={`${currentUserData.firstName} ${currentUserData.lastName}`}
                          className="h-10 w-10 rounded-full object-cover border-2 border-gray-200 group-hover:border-blue-300 transition-colors"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold shadow-lg">
                          {getInitials(currentUserData?.firstName, currentUserData?.lastName)}
                        </div>
                      )}
                      <div className="hidden lg:block text-left">
                        <div className="text-sm font-medium text-gray-900">
                          {currentUserData?.firstName}
                        </div>
                        <div className="text-xs text-gray-500">
                          Welcome back
                        </div>
                      </div>
                      <ChevronDown className="h-4 w-4 text-gray-500 group-hover:text-gray-700 transition-transform duration-200 group-hover:rotate-180" />
                    </Button>

                    {/* Profile Dropdown */}
                    {showProfileMenu && (
                      <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-gray-200 rounded-2xl shadow-2xl z-[1100] overflow-hidden animate-in slide-in-from-top-2 fade-in duration-200">
                        {/* Profile Header */}
                        <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-b border-gray-100">
                          <div className="flex items-center gap-4">
                            {currentUserData?.profilePicture ? (
                              <img
                                src={`http://localhost:5000${currentUserData.profilePicture}`}
                                alt={`${currentUserData.firstName} ${currentUserData.lastName}`}
                                className="h-16 w-16 rounded-full object-cover border-3 border-white shadow-lg"
                              />
                            ) : (
                              <div className="h-16 w-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold text-xl shadow-lg">
                                {getInitials(currentUserData?.firstName, currentUserData?.lastName)}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <h3 className="font-bold text-gray-900 text-lg">
                                {`${currentUserData?.firstName} ${currentUserData?.lastName}`}
                              </h3>
                              <p className="text-sm text-gray-600 truncate">
                                {currentUserData?.email}
                              </p>
                              <div className="mt-2 flex items-center gap-2">
                                <div className="h-2 w-2 rounded-full bg-green-400"></div>
                                <span className="text-xs text-green-600 font-medium">Online</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Menu Items */}
                        <div className="py-2">
                          <Link
                            to="/profile"
                            className="flex items-center gap-3 px-6 py-3 text-gray-700 hover:bg-gray-50 transition-colors group"
                            onClick={() => setShowProfileMenu(false)}
                          >
                            <User className="h-5 w-5 text-gray-400 group-hover:text-blue-500 transition-colors" />
                            <span className="font-medium">My Profile</span>
                          </Link>
                          
                          <Link
                            to="/MyOrders"
                            className="flex items-center gap-3 px-6 py-3 text-gray-700 hover:bg-gray-50 transition-colors group"
                            onClick={() => setShowProfileMenu(false)}
                          >
                            <Package className="h-5 w-5 text-gray-400 group-hover:text-green-500 transition-colors" />
                            <span className="font-medium">My Orders</span>
                          </Link>

                          <button className="w-full flex items-center gap-3 px-6 py-3 text-gray-700 hover:bg-gray-50 transition-colors group">
                            <Heart className="h-5 w-5 text-gray-400 group-hover:text-red-500 transition-colors" />
                            <span className="font-medium">Wishlist</span>
                          </button>

                          <button className="w-full flex items-center gap-3 px-6 py-3 text-gray-700 hover:bg-gray-50 transition-colors group">
                            <Settings className="h-5 w-5 text-gray-400 group-hover:text-gray-600 transition-colors" />
                            <span className="font-medium">Settings</span>
                          </button>

                          <hr className="my-2 border-gray-100" />
                          
                          <button
                            className="w-full flex items-center gap-3 px-6 py-3 text-red-600 hover:bg-red-50 transition-colors group"
                            onClick={() => {
                              setShowProfileMenu(false);
                              dispatch(logout());
                              navigate("/login");
                            }}
                          >
                            <LogOut className="h-5 w-5 group-hover:scale-110 transition-transform" />
                            <span className="font-medium">Sign Out</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Cart */}
              <CartBadge cartCount={cartCount} />

              {/* Mobile Menu */}
              <div className="relative lg:hidden" ref={mobileMenuRef}>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowMobileMenu(!showMobileMenu)}
                  className="h-12 w-12 rounded-full hover:bg-gray-50 transition-all duration-200"
                >
                  <Menu className="h-6 w-6 text-gray-700" />
                </Button>

                {/* Mobile Menu Dropdown */}
                {showMobileMenu && (
                  <div className="absolute right-0 top-full mt-2 w-72 bg-white border border-gray-200 rounded-2xl shadow-2xl z-[1100] overflow-hidden animate-in slide-in-from-top-2 fade-in duration-200">
                    <div className="py-3">
                      <hr className="border-gray-100" />

                      {/* Navigation Links for Mobile */}
                      <div className="py-2">
                        <Link
                          to="/products"
                          className="flex items-center gap-3 px-6 py-3 text-gray-700 hover:bg-gray-50 transition-colors font-medium"
                          onClick={() => setShowMobileMenu(false)}
                        >
                          <Package className="h-5 w-5 text-blue-500" />
                          Products
                        </Link>
                        
                        <button className="w-full flex items-center gap-3 px-6 py-3 text-gray-700 hover:bg-gray-50 transition-colors">
                          <Heart className="h-5 w-5 text-red-500" />
                          <span className="font-medium">Wishlist</span>
                        </button>

                        <Link
                          to="/cart"
                          className="w-full flex items-center justify-between px-6 py-3 text-gray-700 hover:bg-gray-50 transition-colors"
                          onClick={() => setShowMobileMenu(false)}
                        >
                          <div className="flex items-center gap-3">
                            <ShoppingCart className="h-5 w-5 text-green-500" />
                            <span className="font-medium">Shopping Cart</span>
                          </div>
                          {cartCount > 0 && (
                            <Badge className="h-6 w-6 rounded-full p-0 flex items-center justify-center text-xs bg-gradient-to-r from-blue-500 to-blue-600">
                              {cartCount}
                            </Badge>
                          )}
                        </Link>
                      </div>

                      <hr className="border-gray-100" />

                      {/* Categories */}
                      <div className="py-2">
                        <div className="px-6 py-2">
                          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Categories</h4>
                        </div>
                        
                        {[
                          { icon: Smartphone, label: 'Smartphones', color: 'text-blue-500' },
                          { icon: Laptop, label: 'Laptops', color: 'text-purple-500' },
                          { icon: Headphones, label: 'Audio', color: 'text-green-500' },
                          { icon: Camera, label: 'Cameras', color: 'text-red-500' },
                          { icon: Watch, label: 'Wearables', color: 'text-orange-500' },
                          { icon: Gamepad2, label: 'Gaming', color: 'text-indigo-500' },
                        ].map(({ icon: Icon, label, color }) => (
                          <button
                            key={label}
                            className="w-full flex items-center gap-3 px-6 py-3 text-gray-700 hover:bg-gray-50 transition-colors group"
                            onClick={() => setShowMobileMenu(false)}
                          >
                            <Icon className={`h-5 w-5 ${color} group-hover:scale-110 transition-transform`} />
                            <span className="font-medium">{label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}

export default memo(Header);