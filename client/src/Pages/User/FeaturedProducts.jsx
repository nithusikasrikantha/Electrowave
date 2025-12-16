import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { setCart, setError as setCartError } from "../../store/cartSlice";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  Heart,
  ShoppingCart,
  Eye,
  Star,
  Loader2,
  Sparkles,
  Package,
} from "lucide-react";
import { Card, CardContent } from "../ui/Card";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";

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
        products
          .slice(0, 4) // Limit to 4 products for featured section
          .map((product) => ({
            ...product,
            rating: Number(product.rating) || 0,
            numReviews: Number(product.numReviews) || 0,
            badge: product.badge || "Featured", // Fallback badge if none exists
          }))
      );
    } catch (error) {
      console.error("Error fetching products:", error);
      setError(error.response?.data?.message || "Failed to load featured products.");
      toast.error(error.response?.data?.message || "Failed to load featured products.", {
        autoClose: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  return { products, loading, error };
};

function StarRating({ rating = 0, numReviews = 0, size = 4 }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            className={`h-${size} w-${size} transition-colors ${
              i < Math.floor(rating) ? "fill-amber-400 text-amber-400" : "text-gray-300"
            }`}
          />
        ))}
      </div>
      <span className="text-sm text-gray-600 font-medium">
        {rating.toFixed(1)} ({numReviews} {numReviews === 1 ? "review" : "reviews"})
      </span>
    </div>
  );
}

function FeaturedProductCard({ product }) {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated, token } = useSelector((state) => state.auth || {});
  const cartItems = useSelector((state) => state.cart.cart?.items) || [];

  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const handleQuantityChange = (delta) => {
    const newQuantity = Math.max(1, Math.min(product.stock || 999, quantity + delta));
    setQuantity(newQuantity);
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setAddingToCart(true);

    try {
      if (!token || !isAuthenticated) {
        toast.error("Please log in to add to cart.", { autoClose: 3000 });
        setTimeout(() => navigate("/login"), 3500);
        return;
      }

      const existingItem = cartItems.find((item) => item.product._id === product._id);

      if (existingItem) {
        const newQuantity = existingItem.quantity + quantity;
        if (newQuantity > product.stock) {
          toast.error(`Cannot add more than ${product.stock} items to cart.`, {
            autoClose: 3000,
          });
          return;
        }

        const response = await axios.put(
          `http://localhost:5000/api/cart/${product._id}`,
          { quantity: newQuantity },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        dispatch(setCart(response.data));
        toast.info("Cart updated with additional quantity!", { autoClose: 2000 });
      } else {
        const response = await axios.post(
          "http://localhost:5000/api/cart",
          { productId: product._id, quantity },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        dispatch(setCart(response.data));
        toast.success("Added to cart!", { autoClose: 2000 });
      }
    } catch (err) {
      console.error("Error adding to cart:", err);
      const errorMessage = err.response?.data?.message || "Failed to add to cart.";
      dispatch(setCartError(errorMessage));
      toast.error(errorMessage, { autoClose: 3000 });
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
    toast.info(isWishlisted ? "Removed from wishlist" : "Added to wishlist", {
      autoClose: 2000,
    });
  };

  return (
    <Card
      className="group bg-white/90 backdrop-blur-xl border border-gray-100/60 rounded-3xl overflow-hidden hover:shadow-2xl hover:shadow-gray-900/10 transition-all duration-700 transform hover:-translate-y-3 hover:border-gray-200/80"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="relative overflow-hidden">
        <div
          className={`absolute inset-0 bg-gradient-to-br from-gray-50 to-gray-100 transition-opacity duration-500 ${
            imageLoaded ? "opacity-0" : "opacity-100"
          }`}
        />
        <img
          src={
            product.images && product.images.length > 0
              ? `http://localhost:5000/uploads/${product.images[0]}`
              : "/placeholder.svg"
          }
          alt={product.productName || "Product"}
          className="w-full h-64 object-cover group-hover:scale-110 transition-transform duration-1000 ease-out"
          onLoad={() => setImageLoaded(true)}
          onError={(e) => {
            e.target.src = "/placeholder.svg";
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        {product.badge && (
          <Badge
            className="absolute top-4 left-4 bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg backdrop-blur-sm"
          >
            <Sparkles className="h-3 w-3 inline mr-1" />
            {product.badge}
          </Badge>
        )}
        {discount > 0 && (
          <Badge className="absolute top-4 right-4 bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg animate-pulse">
            -{discount}%
          </Badge>
        )}
        <Button
          size="icon"
          variant="secondary"
          className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm hover:bg-white rounded-full p-3 shadow-lg hover:shadow-xl transform hover:scale-110 opacity-0 group-hover:opacity-100 transition-all duration-500"
          onClick={handleWishlistToggle}
        >
          <Heart
            className={`h-5 w-5 transition-colors ${
              isWishlisted ? "fill-red-500 text-red-500" : "text-gray-600"
            }`}
          />
        </Button>
      </div>
      <CardContent className="p-6">
        <div className="space-y-4">
          <h3 className="font-bold text-xl text-gray-900 group-hover:text-indigo-600 transition-colors line-clamp-2">
            {product.productName || "Product Name"}
          </h3>
          <StarRating
            rating={Number(product.rating) || 0}
            numReviews={Number(product.numReviews) || 0}
            size={4}
          />
          <div className="flex items-center gap-4">
            <span className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              ${product.price || 0}
            </span>
            {product.originalPrice > product.price && (
              <span className="text-lg text-gray-500 line-through">
                ${product.originalPrice}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mb-4">
            <Package className="h-4 w-4 text-green-600" />
            <span className="text-sm font-medium text-green-600">
              {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
            </span>
          </div>
          <div className="flex gap-3">
            <Button
              className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:from-indigo-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed flex items-center justify-center font-semibold transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              onClick={handleAddToCart}
              disabled={addingToCart || product.stock === 0}
            >
              {addingToCart ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <ShoppingCart className="h-4 w-4 mr-2" />
              )}
              {addingToCart ? "Adding..." : "Add to Cart"}
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="px-4 py-3 border border-gray-200 hover:bg-gray-50 rounded-xl transition-all duration-300 shadow-sm hover:shadow-md group/btn"
              onClick={handleViewDetails}
              title="View Details"
            >
              <Eye className="h-5 w-5 text-gray-600 group-hover/btn:text-indigo-600 transition-colors" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function FeaturedProducts() {
  const { products, loading, error } = useProducts();

  if (loading) {
    return (
      <section className="py-16 bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-100/40">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="relative mb-8">
            <div className="w-24 h-24 border-4 border-indigo-200 rounded-full animate-spin"></div>
            <div className="w-24 h-24 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin absolute top-0"></div>
          </div>
          <h3 className="text-3xl font-bold text-gray-900 mb-2">Loading Featured Products</h3>
          <p className="text-gray-600 text-lg">Curating the best selection for you...</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-16 bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-100/40">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-8">
            <Loader2 className="h-12 w-12 text-red-500" />
          </div>
          <h3 className="text-3xl font-bold text-gray-900 mb-4">Oops! Something went wrong</h3>
          <p className="text-gray-600 mb-8 text-lg">{error}</p>
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return (
      <section className="py-16 bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-100/40">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h3 className="text-3xl font-bold text-gray-900 mb-4">No Featured Products Available</h3>
          <p className="text-gray-600 mb-8 text-lg">Check back soon for our curated selection!</p>
          <Button
            variant="outline"
            size="lg"
            className="px-8 py-4 text-gray-600 hover:text-gray-900 hover:bg-white/60 rounded-2xl transition-all duration-300 backdrop-blur-sm border border-gray-200/60 shadow-sm hover:shadow-md"
            onClick={() => window.location.href = "/products"}
          >
            View All Products
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-100/40">
      <ToastContainer position="top-right" autoClose={3000} />
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Featured <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">Products</span>
          </h2>
          <p className="text-lg text-gray-600">Handpicked devices with the best performance and value</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {products.map((product) => (
            <FeaturedProductCard key={product._id} product={product} />
          ))}
        </div>
        <div className="text-center mt-12">
          <Button
            variant="outline"
            size="lg"
            className="px-8 py-4 text-gray-600 hover:text-gray-900 hover:bg-white/60 rounded-2xl transition-all duration-300 backdrop-blur-sm border border-gray-200/60 shadow-sm hover:shadow-md"
            onClick={() => window.location.href = "/products"}
          >
            View All Products
          </Button>
        </div>
      </div>
    </section>
  );
}