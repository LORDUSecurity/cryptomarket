import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { CartContext } from '../../context/CartContext';
import { ShoppingCart } from 'lucide-react';

const Catalog = () => {
  const [products, setProducts] = useState([]);
  const { addToCart } = useContext(CartContext);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/products');
        setProducts(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchProducts();
  }, []);

  const handleAddToCart = async (productId) => {
    const success = await addToCart(productId, 1);
    if (success) {
      alert('Added to cart!');
    }
  };

  return (
    <div>
      <h2 className="mb-4">Product Catalog</h2>
      <div className="grid grid-cols-4 gap-4">
        {products.map(product => (
          <div key={product.id} className="card product-card">
            <Link to={`/product/${product.id}`} style={{ display: 'block' }}>
              {product.image_url ? (
                <img src={product.image_url} alt={product.name} className="product-image" />
              ) : (
                <div className="product-image flex items-center justify-center text-muted">No Image</div>
              )}
            </Link>
            <div className="flex-1">
              <Link to={`/product/${product.id}`}><h3 className="card-title">{product.name}</h3></Link>
              <p className="card-subtitle mb-2">Sold by: {product.store_name}</p>
              <div className="product-price">{Number(product.price).toFixed(4)} ETH</div>
              <p className="text-muted mb-4" style={{fontSize: '0.9rem'}}>{product.description.substring(0, 100)}...</p>
            </div>
            <button 
              className="btn btn-primary flex items-center justify-center gap-2" 
              onClick={() => handleAddToCart(product.id)}
            >
              <ShoppingCart size={16} /> Add to Cart
            </button>
          </div>
        ))}
      </div>
      {products.length === 0 && <p className="text-center mt-4">No products available.</p>}
    </div>
  );
};

export default Catalog;
