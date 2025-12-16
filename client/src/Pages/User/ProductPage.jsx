import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Heart,
  Search,
  ShoppingCart,
  Star,
  Eye,
  X,
  Grid,
  List,
  ChevronDown,
  Sparkles,
  Plus,
  Minus,
  Loader2,
  AlertCircle,
  Package,
  CheckCircle2,
  ShoppingBag,
  Info,
  Filter,
  SlidersHorizontal,
  TrendingUp,
  Zap,
  Award,
  ArrowRight,
  RefreshCw,
  Tag,
  Clock,
  Shield
} from "lucide-react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Footer from "../../components/User/ProductFooter";
import { useDispatch, useSelector } from "react-redux";
import { setCart, setError as setCartError } from "../../store/cartSlice";

// Premium Loading Component
const PremiumLoader = ({ message = "Loading Products", subtitle = "Curating premium collection..." }) => {
  const [dots, setDots] = useState(0);
  const [loadingPhase, setLoadingPhase] = useState(0);
  
  useEffect(() => {
    const interval = setInterval(() => setDots(prev => (prev + 1) % 4), 500);
    const phaseInterval = setInterval(() => setLoadingPhase(prev => (prev + 1) % 3), 2000);
    
    return () => {
      clearInterval(interval);
      clearInterval(phaseInterval);
    };
  }, []);

  const phases = [
    "Analyzing product catalog",
    "Optimizing user experience", 
    "Finalizing product display"
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-indigo-50/30 to-purple-50/40 flex items-center justify-center relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 opacity-60">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-r from-indigo-200/20 to-purple-200/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-gradient-to-r from-blue-200/15 to-cyan-200/15 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="text-center z-10 relative bg-white/80 backdrop-blur-xl rounded-3xl p-12 shadow-2xl border border-white/50">
        {/* Loading Animation */}
        <div className="relative mb-8">
          <div className="w-24 h-24 relative mx-auto">
            <div className="absolute inset-0 border-4 border-transparent bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full animate-spin">
              <div className="w-full h-full bg-white rounded-full scale-75"></div>
            </div>
            <div className="absolute inset-2 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
              <Sparkles className="h-8 w-8 text-white animate-bounce" />
            </div>
          </div>
        </div>

        <h3 className="text-3xl font-bold text-gray-900 mb-2">
          {message}
          <span className="inline-block w-4">
            {'.'.repeat(dots)}
          </span>
        </h3>
        <p className="text-indigo-600 font-semibold mb-2">
          {phases[loadingPhase]}
        </p>
        <p className="text-gray-600">
          {subtitle}
        </p>

        {/* Progress bar */}
        <div className="mt-6 w-64 mx-auto">
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full animate-pulse"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Enhanced Toast Components
const CustomToast = ({ type, message, icon: Icon, title }) => (
  <div className="flex items-start gap-3 p-1">
    <div className={`p-2.5 rounded-xl ${
      type === 'success' ? 'bg-emerald-100 text-emerald-600' :
      type === 'error' ? 'bg-red-100 text-red-600' :
      type === 'info' ? 'bg-blue-100 text-blue-600' :
      'bg-amber-100 text-amber-600'
    }`}>
      <Icon className="h-5 w-5" />
    </div>
    <div className="flex-1 min-w-0">
      {title && <p className="font-bold text-gray-900 text-sm mb-1">{title}</p>}
      <p className="text-gray-700 text-sm leading-relaxed">{message}</p>
    </div>
  </div>
);

// Toast Functions
const showSuccessToast = (message, title = "Success!") => {
  toast.success(<CustomToast type="success" message={message} icon={CheckCircle2} title={title} />, {
    position: "top-right",
    autoClose: 3000,
    className: "bg-white shadow-xl border border-emerald-100 rounded-xl",
    bodyClassName: "p-2",
    progressClassName: "bg-gradient-to-r from-emerald-500 to-green-500",
  });
};

const showErrorToast = (message, title = "Error") => {
  toast.error(<CustomToast type="error" message={message} icon={AlertCircle} title={title} />, {
    position: "top-right",
    autoClose: 4000,
    className: "bg-white shadow-xl border border-red-100 rounded-xl",
    bodyClassName: "p-2",
    progressClassName: "bg-gradient-to-r from-red-500 to-pink-500",
  });
};

const showInfoToast = (message, title = "Info") => {
  toast.info(<CustomToast type="info" message={message} icon={Info} title={title} />, {
    position: "top-right",
    autoClose: 3000,
    className: "bg-white shadow-xl border border-blue-100 rounded-xl",
    bodyClassName: "p-2",
    progressClassName: "bg-gradient-to-r from-blue-500 to-indigo-500",
  });
};

const showCartToast = (message, title = "Cart Updated!") => {
  toast.success(<CustomToast type="success" message={message} icon={ShoppingBag} title={title} />, {
    position: "top-right",
    autoClose: 2500,
    className: "bg-white shadow-xl border border-indigo-100 rounded-xl",
    bodyClassName: "p-2",
    progressClassName: "bg-gradient-to-r from-indigo-500 to-purple-500",
  });
};

// Custom hooks
const useProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await axios.get("http://localhost:5000/api/products");
      const products = Array.isArray(response.data) ? response.data : [];
      setProducts(
        products.map((product) => ({
          ...product,
          rating: Number(product.rating) || 0,
          numReviews: Number(product.numReviews) || 0,
        }))
      );
    } catch (error) {
      console.error("Error fetching products:", error);
      const errorMessage = error.response?.data?.message || "Failed to load products. Please try again.";
      setError(errorMessage);
      showErrorToast(errorMessage, "Loading Error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  return { products, loading, error, fetchProducts };
};

const useCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await axios.get("http://localhost:5000/api/categories");
      const categoriesData = response.data?.data || [];
      setCategories(categoriesData);
    } catch (error) {
      console.error("Error fetching categories:", error);
      const errorMessage = error.response?.data?.message || "Failed to load categories.";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  return { categories, loading, error, fetchCategories };
};

// Star Rating Component
function StarRatingWithLink({ rating = 0, numReviews = 0, productId, size = 4 }) {
  return (
    <div className="flex items-center gap-2">
      <Link
        to={`/product/${productId}/reviews`}
        className="flex items-center gap-2 hover:opacity-80 transition-opacity group"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              className={`h-${size} w-${size} transition-colors ${
                i < Math.floor(rating) 
                  ? "fill-amber-400 text-amber-400" 
                  : "text-gray-300"
              }`}
            />
          ))}
        </div>
        <span className="text-sm text-gray-600 font-medium group-hover:text-indigo-600 transition-colors">
          {rating.toFixed(1)} ({numReviews})
        </span>
      </Link>
    </div>
  );
}

// Product Card Component
function ProductCard({ product, viewMode = "grid" }) {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated, token } = useSelector((state) => state.auth || {});
  const cartItems = useSelector((state) => state.cart.cart?.items) || [];

  const discount = product.originalPrice && product.originalPrice > product.price
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const isOutOfStock = product.stock === 0 || product.stock < 1;
  const isLowStock = product.stock <= 5 && product.stock > 0;

  const handleQuantityChange = (delta) => {
    const newQuantity = Math.max(1, Math.min(product.stock || 999, quantity + delta));
    setQuantity(newQuantity);
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isOutOfStock) {
      showErrorToast("This product is currently out of stock", "Stock Alert");
      return;
    }

    setAddingToCart(true);

    try {
      if (!token || !isAuthenticated) {
        showErrorToast("Please sign in to add items to your cart", "Authentication Required");
        setTimeout(() => navigate("/login"), 2000);
        return;
      }

      const existingItem = cartItems.find((item) => item.product._id === product._id);

      if (existingItem) {
        const newQuantity = existingItem.quantity + quantity;
        if (newQuantity > product.stock) {
          showErrorToast(`Only ${product.stock} items available`, "Stock Limit");
          return;
        }

        const response = await axios.put(
          `http://localhost:5000/api/cart/${product._id}`,
          { quantity: newQuantity },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        dispatch(setCart(response.data));
        showCartToast(`Added ${quantity} more item${quantity > 1 ? 's' : ''}`);
      } else {
        const response = await axios.post(
          "http://localhost:5000/api/cart",
          { productId: product._id, quantity },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        dispatch(setCart(response.data));
        showCartToast(`Added ${quantity} item${quantity > 1 ? 's' : ''} to cart`);
      }
    } catch (err) {
      console.error("Error adding to cart:", err);
      const errorMessage = err.response?.data?.message || "Unable to add item to cart";
      dispatch(setCartError(errorMessage));
      showErrorToast(errorMessage, "Cart Error");
    } finally {
      setAddingToCart(false);
    }
  };

  const handleViewDetails = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/product/${product._id}`);
  };

  const handleWishlistToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsWishlisted(!isWishlisted);
    showInfoToast(
      isWishlisted ? "Removed from wishlist" : "Added to wishlist",
      isWishlisted ? "Removed" : "Saved"
    );
  };

  // List View
  if (viewMode === "list") {
    return (
      <div className="group bg-white border border-gray-200 rounded-2xl overflow-hidden hover:shadow-xl transition-all duration-300 hover:border-indigo-200">
        <div className="flex">
          <div className="relative w-72 h-48 flex-shrink-0 overflow-hidden bg-gray-50">
            {!imageLoaded && (
              <div className="absolute inset-0 bg-gradient-to-br from-gray-100 to-gray-200 animate-pulse flex items-center justify-center">
                <Package className="h-12 w-12 text-gray-400" />
              </div>
            )}
            <img
              src={
                product.images && product.images.length > 0
                  ? `http://localhost:5000/uploads/${product.images[0]}`
                  : "/placeholder.svg"
              }
              alt={product.productName || "Product"}
              className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
                isOutOfStock ? 'grayscale opacity-50' : ''
              } ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
              onLoad={() => setImageLoaded(true)}
              onError={(e) => {
                e.target.src = "/placeholder.svg";
                setImageLoaded(true);
              }}
            />
            
            {/* Badges */}
            <div className="absolute top-3 left-3 flex flex-col gap-2">
              {isOutOfStock && (
                <span className="bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                  OUT OF STOCK
                </span>
              )}
              {discount > 0 && !isOutOfStock && (
                <span className="bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                  -{discount}% OFF
                </span>
              )}
              {isLowStock && !isOutOfStock && (
                <span className="bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full animate-pulse">
                  Only {product.stock} left!
                </span>
              )}
            </div>
            
            <button
              onClick={handleWishlistToggle}
              className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 hover:bg-white rounded-full p-2 shadow-lg"
            >
              <Heart className={`h-4 w-4 ${isWishlisted ? "fill-red-500 text-red-500" : "text-gray-600"}`} />
            </button>
          </div>
          
          <div className="flex-1 p-6 flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-xl mb-3 text-gray-900 line-clamp-2 group-hover:text-indigo-600 transition-colors">
                {product.productName || "Product Name"}
              </h3>
              
              <div className="mb-3">
                <StarRatingWithLink
                  rating={Number(product.rating) || 0}
                  numReviews={Number(product.numReviews) || 0}
                  productId={product._id}
                />
              </div>
              
              <div className="flex items-center gap-3 mb-4">
                <span className={`text-2xl font-bold text-indigo-600 ${isOutOfStock ? 'opacity-50' : ''}`}>
                  ${product.price || 0}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className={`text-lg text-gray-500 line-through ${isOutOfStock ? 'opacity-50' : ''}`}>
                    ${product.originalPrice}
                  </span>
                )}
                {discount > 0 && (
                  <span className="text-sm font-bold text-green-600 bg-green-100 px-2 py-1 rounded-full">
                    Save ${(product.originalPrice - product.price).toFixed(2)}
                  </span>
                )}
              </div>
              
              <div className="flex items-center gap-2 mb-4">
                <Package className={`h-4 w-4 ${isOutOfStock ? 'text-red-500' : isLowStock ? 'text-orange-500' : 'text-green-500'}`} />
                <span className={`text-sm font-medium ${isOutOfStock ? 'text-red-500' : isLowStock ? 'text-orange-500' : 'text-green-500'}`}>
                  {isOutOfStock ? "Out of stock" : isLowStock ? `Only ${product.stock} left` : `${product.stock} in stock`}
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className={`flex items-center border border-gray-300 rounded-lg ${isOutOfStock ? 'opacity-50' : ''}`}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleQuantityChange(-1);
                  }}
                  disabled={quantity <= 1 || isOutOfStock}
                  className="p-2 hover:bg-gray-100 transition-colors disabled:opacity-50"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="px-4 py-2 font-semibold">{quantity}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleQuantityChange(1);
                  }}
                  disabled={quantity >= (product.stock || 999) || isOutOfStock}
                  className="p-2 hover:bg-gray-100 transition-colors disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              
              <button
                onClick={handleAddToCart}
                disabled={addingToCart || isOutOfStock}
                className={`flex-1 py-2.5 px-6 rounded-lg flex items-center justify-center font-semibold transition-all ${
                  isOutOfStock 
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                    : addingToCart
                    ? 'bg-gray-400 text-white cursor-not-allowed'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md hover:shadow-lg'
                }`}
              >
                {addingToCart ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <ShoppingCart className="h-4 w-4 mr-2" />
                )}
                {isOutOfStock ? "Out of Stock" : addingToCart ? "Adding..." : "Add to Cart"}
              </button>
              
              <button
                onClick={handleViewDetails}
                className="px-3 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                title="View Details"
              >
                <Eye className="h-4 w-4 text-gray-600" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Grid View
  return (
    <div className="group bg-white border border-gray-200 rounded-2xl overflow-hidden hover:shadow-xl transition-all duration-300 hover:border-indigo-200 hover:-translate-y-1">
      <div className="relative overflow-hidden bg-gray-50 h-64">
        {!imageLoaded && (
          <div className="absolute inset-0 bg-gradient-to-br from-gray-100 to-gray-200 animate-pulse flex items-center justify-center">
            <Package className="h-16 w-16 text-gray-400" />
          </div>
        )}
        <img
          src={
            product.images && product.images.length > 0
              ? `http://localhost:5000/uploads/${product.images[0]}`
              : "/placeholder.svg"
          }
          alt={product.productName || "Product"}
          className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
            isOutOfStock ? 'grayscale opacity-50' : ''
          } ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
          onLoad={() => setImageLoaded(true)}
          onError={(e) => {
            e.target.src = "/placeholder.svg";
            setImageLoaded(true);
          }}
        />
        
        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {isOutOfStock && (
            <span className="bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
              OUT OF STOCK
            </span>
          )}
          {discount > 0 && !isOutOfStock && (
            <span className="bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
              -{discount}% OFF
            </span>
          )}
          {isLowStock && !isOutOfStock && (
            <span className="bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full animate-pulse">
              Only {product.stock} left!
            </span>
          )}
        </div>
        
        <button
          onClick={handleWishlistToggle}
          className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 hover:bg-white rounded-full p-2 shadow-lg"
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? "fill-red-500 text-red-500" : "text-gray-600"}`} />
        </button>
      </div>
      
      <div className="p-5">
        <h3 className="font-bold text-lg mb-3 text-gray-900 line-clamp-2 group-hover:text-indigo-600 transition-colors">
          {product.productName || "Product Name"}
        </h3>
        
        <div className="mb-3">
          <StarRatingWithLink
            rating={Number(product.rating) || 0}
            numReviews={Number(product.numReviews) || 0}
            productId={product._id}
          />
        </div>
        
        <div className="flex items-center gap-3 mb-3">
          <span className={`text-xl font-bold text-indigo-600 ${isOutOfStock ? 'opacity-50' : ''}`}>
            ${product.price || 0}
          </span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className={`text-base text-gray-500 line-through ${isOutOfStock ? 'opacity-50' : ''}`}>
              ${product.originalPrice}
            </span>
          )}
        </div>
        
        {discount > 0 && (
          <div className="mb-3">
            <span className="text-xs font-bold text-green-600 bg-green-100 px-2 py-1 rounded-full">
              Save ${(product.originalPrice - product.price).toFixed(2)}
            </span>
          </div>
        )}
        
        <div className="flex items-center gap-2 mb-4">
          <Package className={`h-4 w-4 ${isOutOfStock ? 'text-red-500' : isLowStock ? 'text-orange-500' : 'text-green-500'}`} />
          <span className={`text-sm font-medium ${isOutOfStock ? 'text-red-500' : isLowStock ? 'text-orange-500' : 'text-green-500'}`}>
            {isOutOfStock ? "Out of stock" : isLowStock ? `Only ${product.stock} left!` : `${product.stock} available`}
          </span>
        </div>
        
        <div className={`flex items-center gap-2 mb-4 ${isOutOfStock ? 'opacity-50' : ''}`}>
          <span className="text-sm font-medium text-gray-700">Qty:</span>
          <div className="flex items-center border border-gray-300 rounded-lg">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleQuantityChange(-1);
              }}
              disabled={quantity <= 1 || isOutOfStock}
              className="p-1.5 hover:bg-gray-100 transition-colors disabled:opacity-50"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="px-3 py-1.5 font-semibold text-sm">{quantity}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleQuantityChange(1);
              }}
              disabled={quantity >= (product.stock || 999) || isOutOfStock}
              className="p-1.5 hover:bg-gray-100 transition-colors disabled:opacity-50"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={handleAddToCart}
            disabled={addingToCart || isOutOfStock}
            className={`flex-1 py-2.5 rounded-lg flex items-center justify-center font-semibold text-sm transition-all ${
              isOutOfStock 
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                : addingToCart
                ? 'bg-gray-400 text-white cursor-not-allowed'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md hover:shadow-lg'
            }`}
          >
            {addingToCart ? (
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            ) : (
              <ShoppingCart className="h-4 w-4 mr-1" />
            )}
            {isOutOfStock ? "Out of Stock" : addingToCart ? "Adding..." : "Add to Cart"}
          </button>
          
          <button
            onClick={handleViewDetails}
            className="px-3 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            title="View Details"
          >
            <Eye className="h-4 w-4 text-gray-600" />
          </button>
        </div>
      </div>
    </div>
  );
}

// Main Product Page Component
function ProductPage() {
  const { products, loading, error, fetchProducts } = useProducts();
  const { categories } = useCategories();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");
  const [activeBrand, setActiveBrand] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [viewMode, setViewMode] = useState("grid");
  const searchRef = useRef(null);

  // Get available brands based on selected category
  const getAvailableBrands = () => {
    if (activeCategory === "all") {
      const allBrands = categories.reduce((brands, category) => {
        return [...brands, ...(category.brands || [])];
      }, []);
      return [...new Set(allBrands)].sort();
    } else {
      const category = categories.find(cat => cat.name === activeCategory);
      return category ? (category.brands || []).sort() : [];
    }
  };

  const availableBrands = getAvailableBrands();

  // Reset brand filter when category changes
  useEffect(() => {
    setActiveBrand("all");
  }, [activeCategory]);

  const updateSearch = (query) => {
    setSearchQuery(query);
    if (query.trim().length > 0) {
      const filteredSuggestions = [...new Set(products.map((p) => p.productName))]
        .filter((name) => name && name.toLowerCase().includes(query.toLowerCase()))
        .slice(0, 6);
      setSuggestions(filteredSuggestions);
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
      setIsSearching(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setIsSearching(false);
    setSuggestions([]);
    setShowSuggestions(false);
  };

  const selectSuggestion = (suggestion) => {
    setSearchQuery(suggestion);
    setIsSearching(true);
    setShowSuggestions(false);
  };

  const executeSearch = () => {
    if (searchQuery.trim()) {
      setIsSearching(true);
      setShowSuggestions(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const sortedProducts = [...products].sort((a, b) => {
    switch (sortBy) {
      case "price-low":
        return (a.price || 0) - (b.price || 0);
      case "price-high":
        return (b.price || 0) - (a.price || 0);
      case "rating":
        return (Number(b.rating) || 0) - (Number(a.rating) || 0);
      case "newest":
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      case "discount":
        const discountA = a.originalPrice && a.originalPrice > a.price ? ((a.originalPrice - a.price) / a.originalPrice) * 100 : 0;
        const discountB = b.originalPrice && b.originalPrice > b.price ? ((b.originalPrice - b.price) / b.originalPrice) * 100 : 0;
        return discountB - discountA;
      default:
        return 0;
    }
  });

  const filteredProducts = sortedProducts.filter((product) => {
    if (isSearching && searchQuery.trim()) {
      return (
        (product.productName && product.productName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (product.category && product.category.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (product.brand && product.brand.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }
    
    const categoryMatch = activeCategory === "all" || product.category === activeCategory;
    const brandMatch = activeBrand === "all" || product.brand === activeBrand;
    
    return categoryMatch && brandMatch;
  });

  if (loading) {
    return <PremiumLoader />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-indigo-50/30 to-purple-50/40 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto bg-white/90 backdrop-blur-xl rounded-3xl p-12 shadow-2xl border border-white/50">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="h-10 w-10 text-red-500" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-4">Something went wrong</h3>
          <p className="text-gray-600 mb-8 leading-relaxed">{error}</p>
          <button
            onClick={fetchProducts}
            className="px-8 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all shadow-lg hover:shadow-xl font-semibold flex items-center gap-2 mx-auto"
          >
            <RefreshCw className="h-5 w-5" />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-indigo-50/20 to-purple-50/30">
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={true}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        className="mt-16 z-[9999]"
      />
      
      {/* Enhanced Header - Fixed positioning and improved design */}
      <section className="sticky top-0 z-50 bg-white/95 backdrop-blur-xl border-b border-gray-200/50 shadow-sm">
        <div className="container mx-auto px-4 lg:px-6 py-4">
          {/* Primary Controls */}
          <div className="flex flex-col xl:flex-row gap-4 xl:gap-6">
            {/* Search Section */}
            <div className="flex-1 max-w-2xl">
              <div className="relative" ref={searchRef}>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    executeSearch();
                  }}
                >
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500 h-5 w-5 z-10" />
                    <input
                      type="text"
                      placeholder="Search products, brands, categories..."
                      value={searchQuery}
                      onChange={(e) => updateSearch(e.target.value)}
                      onFocus={() => searchQuery.trim() && setShowSuggestions(true)}
                      className="w-full px-4 py-3.5 pl-12 pr-12 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-gray-900 placeholder-gray-500 transition-all shadow-sm hover:shadow-md font-medium"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={clearSearch}
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 z-10 p-1 rounded-full hover:bg-gray-100 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  
                  {/* Search Suggestions - Fixed z-index and improved styling */}
                  {showSuggestions && suggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-2xl mt-2 z-[60] max-h-80 overflow-y-auto">
                      <div className="p-3">
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 py-2 border-b border-gray-100 mb-2">
                          Suggested Products
                        </div>
                        {suggestions.map((suggestion, index) => (
                          <button
                            key={index}
                            type="button"
                            className="w-full text-left px-4 py-3 hover:bg-indigo-50 transition-colors rounded-lg flex items-center gap-3 group"
                            onClick={() => selectSuggestion(suggestion)}
                          >
                            <div className="p-2 bg-indigo-100 rounded-lg group-hover:bg-indigo-200 transition-colors">
                              <Search className="h-4 w-4 text-indigo-600" />
                            </div>
                            <span className="text-gray-700 font-medium group-hover:text-indigo-700 transition-colors flex-1">
                              {suggestion}
                            </span>
                            <ArrowRight className="h-4 w-4 text-gray-400 group-hover:text-indigo-500 transition-colors opacity-0 group-hover:opacity-100" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </form>
              </div>
            </div>

            {/* Filter Controls */}
            <div className="flex flex-col sm:flex-row xl:flex-row items-stretch sm:items-center gap-3">
              {/* Category Filter */}
              <div className="relative">
                <select
                  value={activeCategory}
                  onChange={(e) => {
                    setActiveCategory(e.target.value);
                    if (isSearching) clearSearch();
                  }}
                  className="appearance-none w-full sm:w-48 px-4 py-3.5 pr-10 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white font-medium text-gray-900 transition-all shadow-sm hover:shadow-md"
                >
                  <option value="all">All Categories</option>
                  {categories.map((category) => (
                    <option key={category._id} value={category.name}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5 pointer-events-none" />
              </div>

              {/* Brand Filter */}
              <div className="relative">
                <select
                  value={activeBrand}
                  onChange={(e) => {
                    setActiveBrand(e.target.value);
                    if (isSearching) clearSearch();
                  }}
                  className="appearance-none w-full sm:w-48 px-4 py-3.5 pr-10 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white font-medium text-gray-900 transition-all shadow-sm hover:shadow-md"
                  disabled={availableBrands.length === 0}
                >
                  <option value="all">All Brands</option>
                  {availableBrands.map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5 pointer-events-none" />
              </div>

              {/* View Mode Toggle */}
              <div className="flex bg-white rounded-xl p-1 border border-gray-300 shadow-sm">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`p-2.5 rounded-lg transition-all ${
                    viewMode === "grid"
                      ? "bg-indigo-600 text-white shadow-md"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                  title="Grid View"
                >
                  <Grid className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`p-2.5 rounded-lg transition-all ${
                    viewMode === "list"
                      ? "bg-indigo-600 text-white shadow-md"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  }`}
                  title="List View"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>

              {/* Sort Dropdown */}
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="appearance-none w-full sm:w-52 px-4 py-3.5 pr-10 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white font-medium text-gray-900 transition-all shadow-sm hover:shadow-md"
                >
                  <option value="featured">Featured</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                  <option value="newest">Latest</option>
                  <option value="discount">Best Deals</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Active Filters */}
          {(activeCategory !== "all" || activeBrand !== "all" || isSearching) && (
            <div className="flex items-center gap-3 flex-wrap mt-4 pt-4 border-t border-gray-200">
              <span className="text-sm font-semibold text-gray-600 flex items-center gap-2">
                <Filter className="h-4 w-4" />
                Active filters:
              </span>
              {activeCategory !== "all" && (
                <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold bg-indigo-100 text-indigo-800">
                  {activeCategory}
                  <button
                    onClick={() => setActiveCategory("all")}
                    className="ml-2 hover:bg-indigo-200 rounded-full p-0.5 transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {activeBrand !== "all" && (
                <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold bg-purple-100 text-purple-800">
                  {activeBrand}
                  <button
                    onClick={() => setActiveBrand("all")}
                    className="ml-2 hover:bg-purple-200 rounded-full p-0.5 transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              {isSearching && (
                <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold bg-green-100 text-green-800">
                  "{searchQuery}"
                  <button
                    onClick={clearSearch}
                    className="ml-2 hover:bg-green-200 rounded-full p-0.5 transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
              <button
                onClick={() => {
                  setActiveCategory("all");
                  setActiveBrand("all");
                  clearSearch();
                }}
                className="text-sm text-gray-500 hover:text-gray-700 font-medium transition-colors ml-auto"
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      </section>
      
      {/* Main Content */}
      <main className="container mx-auto px-4 lg:px-6 py-8">
        {isSearching ? (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">
                  Search Results for <span className="text-indigo-600">"{searchQuery}"</span>
                </h2>
                <p className="text-gray-600 text-lg flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-indigo-500" />
                  Found {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''}
                </p>
              </div>
              <button
                onClick={clearSearch}
                className="flex items-center gap-2 px-6 py-3 text-gray-600 hover:text-gray-900 bg-white hover:bg-gray-50 rounded-xl transition-all border border-gray-200 shadow-sm hover:shadow-md"
              >
                <X className="h-4 w-4" />
                Clear Search
              </button>
            </div>
            
            {filteredProducts.length > 0 ? (
              <>
                {/* Results Info */}
                <div className="bg-white rounded-2xl p-4 mb-8 border border-gray-200 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-6 text-sm text-gray-600">
                      <span className="flex items-center gap-2 font-medium">
                        <Package className="h-4 w-4" />
                        {filteredProducts.length} Products
                      </span>
                      {filteredProducts.length > 0 && (
                        <span className="flex items-center gap-2 font-medium">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          Avg {(filteredProducts.reduce((acc, p) => acc + (Number(p.rating) || 0), 0) / filteredProducts.length).toFixed(1)}
                        </span>
                      )}
                      {filteredProducts.length > 0 && (
                        <span className="flex items-center gap-2 font-medium">
                          <TrendingUp className="h-4 w-4 text-green-500" />
                          ${Math.min(...filteredProducts.map(p => p.price || 0))} - ${Math.max(...filteredProducts.map(p => p.price || 0))}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                
                <div
                  className={
                    viewMode === "grid"
                      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                      : "flex flex-col gap-6"
                  }
                >
                  {filteredProducts.map((product) => (
                    <ProductCard key={product._id} product={product} viewMode={viewMode} />
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-20">
                <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Search className="h-10 w-10 text-indigo-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">No products found</h3>
                <p className="text-gray-600 mb-8 max-w-lg mx-auto">
                  We couldn't find any products matching "<span className="font-semibold text-indigo-600">{searchQuery}</span>". 
                  Try different keywords or browse our categories.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <button
                    onClick={clearSearch}
                    className="px-8 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all shadow-lg hover:shadow-xl font-semibold"
                  >
                    Browse All Products
                  </button>
                  <button
                    onClick={() => {
                      setActiveCategory("all");
                      setActiveBrand("all");
                      clearSearch();
                    }}
                    className="px-6 py-3 bg-white border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-semibold"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            {/* Category/Brand Header */}
            <div className="mb-12 text-center">
              <h2 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4">
                {activeCategory === "all" && activeBrand === "all" ? (
                  <>
                    Our <span className="text-indigo-600">Premium</span> Collection
                  </>
                ) : activeCategory !== "all" && activeBrand === "all" ? (
                  <>
                    <span className="text-indigo-600">
                      {activeCategory.charAt(0).toUpperCase() + activeCategory.slice(1)}
                    </span> Collection
                  </>
                ) : activeCategory === "all" && activeBrand !== "all" ? (
                  <>
                    <span className="text-indigo-600">
                      {activeBrand}
                    </span> Products
                  </>
                ) : (
                  <>
                    <span className="text-indigo-600">
                      {activeBrand}
                    </span> {activeCategory} Products
                  </>
                )}
              </h2>
              <p className="text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed mb-6">
                {activeCategory === "all" && activeBrand === "all"
                  ? "Discover our carefully curated selection of premium products, each chosen for exceptional quality and customer satisfaction"
                  : `Explore our exclusive range of ${activeBrand !== "all" ? activeBrand + " " : ""}${activeCategory !== "all" ? activeCategory + " " : ""}products`}
              </p>
              
              {/* Collection Stats */}
              {filteredProducts.length > 0 && (
                <div className="flex flex-wrap justify-center gap-6 text-sm">
                  <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-gray-200 shadow-sm">
                    <Package className="h-4 w-4 text-indigo-600" />
                    <span className="font-semibold text-gray-700">{filteredProducts.length} Products</span>
                  </div>
                  {filteredProducts.length > 0 && (
                    <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-gray-200 shadow-sm">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      <span className="font-semibold text-gray-700">
                        {(filteredProducts.reduce((acc, p) => acc + (Number(p.rating) || 0), 0) / filteredProducts.length).toFixed(1)} Rating
                      </span>
                    </div>
                  )}
                  {filteredProducts.length > 0 && (
                    <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-gray-200 shadow-sm">
                      <TrendingUp className="h-4 w-4 text-green-500" />
                      <span className="font-semibold text-gray-700">
                        ${Math.min(...filteredProducts.map(p => p.price || 0))} - ${Math.max(...filteredProducts.map(p => p.price || 0))}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
            
            {filteredProducts.length > 0 ? (
              <>
                {/* Sort Info */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <span className="font-semibold">
                      Showing {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''}
                    </span>
                    <span className="hidden sm:inline">•</span>
                    <span>
                      Sorted by: <span className="font-semibold text-gray-700">
                        {sortBy === "featured" && "Featured"}
                        {sortBy === "price-low" && "Price: Low to High"}
                        {sortBy === "price-high" && "Price: High to Low"}
                        {sortBy === "rating" && "Top Rated"}
                        {sortBy === "newest" && "Latest"}
                        {sortBy === "discount" && "Best Deals"}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-gray-500">View:</span>
                    <span className="font-semibold text-gray-700 capitalize">{viewMode}</span>
                  </div>
                </div>

                <div
                  className={
                    viewMode === "grid"
                      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                      : "flex flex-col gap-6"
                  }
                >
                  {filteredProducts.map((product) => (
                    <ProductCard key={product._id} product={product} viewMode={viewMode} />
                  ))}
                </div>

                {/* End of Results */}
                <div className="mt-16 text-center">
                  <div className="inline-flex items-center gap-3 bg-white px-6 py-3 rounded-full border border-gray-200 shadow-sm">
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    <span className="text-gray-700 font-medium">
                      You've viewed all {filteredProducts.length} products
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-20">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Package className="h-10 w-10 text-gray-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">No products available</h3>
                <p className="text-gray-600 mb-8 max-w-lg mx-auto">
                  No products match your current filters. Try adjusting your selection or explore different categories.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <button
                    onClick={() => {
                      setActiveCategory("all");
                      setActiveBrand("all");
                    }}
                    className="px-8 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all shadow-lg hover:shadow-xl font-semibold"
                  >
                    View All Products
                  </button>
                  <button
                    onClick={() => {
                      if (activeCategory !== "all") setActiveCategory("all");
                      else if (activeBrand !== "all") setActiveBrand("all");
                    }}
                    className="px-6 py-3 bg-white border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-semibold"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default ProductPage;