import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { CartContext } from '../../context/CartContext';
import { ShoppingCart, ArrowLeft } from 'lucide-react';

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useContext(CartContext);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/products/${id}`);
        setProduct(res.data);
        if (res.data.images && res.data.images.length > 0) {
          setSelectedImage(res.data.images[0]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  const handleAddToCart = async () => {
    const success = await addToCart(product.id, 1);
    if (success) {
      alert('Added to cart!');
    }
  };

  if (loading) return <div>Loading...</div>;
  if (!product) return <div>Product not found</div>;

  return (
    <div className="product-detail-page">
      <button className="btn btn-secondary mb-6 flex items-center gap-2" onClick={() => navigate(-1)}>
        <ArrowLeft size={16} /> Back to Catalog
      </button>
      
      <div className="product-detail-layout">
        {/* Left: Gallery */}
        <div className="gallery-section">
          {product.images && product.images.length > 0 ? (
            <div className="gallery-container">
              <div className="main-image-wrapper">
                <img 
                  src={selectedImage} 
                  alt={product.name} 
                  className="main-image"
                />
              </div>
              <div className="thumbnails-scroll">
                {product.images.map((img, idx) => (
                  <div 
                    key={idx} 
                    className={`thumbnail-wrapper ${selectedImage === img ? 'active' : ''}`}
                    onClick={() => setSelectedImage(img)}
                  >
                    <img src={img} alt={`${product.name} thumbnail ${idx}`} className="thumbnail-img" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="no-image-placeholder">
              No Images Available
            </div>
          )}
        </div>
        
        {/* Right: Info */}
        <div className="info-section">
          <div className="info-header">
            <span className="category-badge">Premium Marketplace</span>
            <h1 className="product-title">{product.name}</h1>
            <div className="seller-info">
              <span className="text-muted">Listed by</span>
              <span className="seller-name">{product.store_name}</span>
            </div>
          </div>

          <div className="price-tag">
            <span className="price-value">{Number(product.price).toFixed(4)}</span>
            <span className="currency-label">ETH</span>
          </div>
          
          <div className="detail-group">
            <h3 className="section-label">Description</h3>
            <p className="product-description">{product.description}</p>
          </div>
          
          <div className="stock-info">
            <div className={`stock-status ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}`}>
              {product.stock > 0 ? `${product.stock} units in stock` : 'Out of stock'}
            </div>
          </div>

          <button 
            className="btn btn-primary add-to-cart-btn" 
            disabled={product.stock <= 0}
            onClick={handleAddToCart}
          >
            <ShoppingCart size={22} /> Add to Bag
          </button>

          <div className="guarantee-badge">
            <div className="guarantee-icon">🛡️</div>
            <div className="guarantee-text">
              <strong>Secure Crypto Transaction</strong>
              <p>Verified by Smart Contract event listeners</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
