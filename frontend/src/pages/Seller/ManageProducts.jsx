import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../../context/AuthContext';

const ManageProducts = () => {
  const [products, setProducts] = useState([]);
  const [formData, setFormData] = useState({ name: '', description: '', price: '', stock: '' });
  const [images, setImages] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const { user } = useContext(AuthContext);

  const fetchProducts = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/seller/products');
      setProducts(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user.isApproved) return alert('Your account is not approved yet.');
    if (!isEditing && (!images || images.length === 0)) return alert('Please upload at least one image.');

    const data = new FormData();
    data.append('name', formData.name);
    data.append('description', formData.description);
    data.append('price', formData.price);
    data.append('stock', formData.stock);
    for (let i = 0; i < images.length; i++) {
      data.append('images', images[i]);
    }

    try {
      if (isEditing) {
        await axios.put(`http://localhost:5000/api/seller/products/${editingId}`, data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        alert('Product updated successfully!');
      } else {
        await axios.post('http://localhost:5000/api/seller/products', data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        alert('Product created successfully!');
      }
      
      setFormData({ name: '', description: '', price: '', stock: '' });
      setImages(null);
      setIsEditing(false);
      setEditingId(null);
      e.target.reset(); // clear file input
      fetchProducts();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save product');
    }
  };

  const handleEdit = (product) => {
    setFormData({
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock
    });
    setIsEditing(true);
    setEditingId(product.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/seller/products/${id}`);
      fetchProducts();
      alert('Product deleted successfully');
    } catch (err) {
      alert('Failed to delete product');
    }
  };

  return (
    <div className="grid grid-cols-3 gap-4">
      <div className="col-span-1">
        <div className="card">
          <h3 className="card-title mb-4">{isEditing ? 'Edit Product' : 'Add New Product'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Product Name</label>
              <input type="text" name="name" className="form-input" value={formData.name} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea name="description" className="form-textarea" value={formData.description} onChange={handleChange}></textarea>
            </div>
            <div className="form-group">
              <label className="form-label">Price (ETH)</label>
              <input type="number" step="0.0001" name="price" className="form-input" value={formData.price} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Initial Stock</label>
              <input type="number" name="stock" className="form-input" value={formData.stock} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Images (Select multiple) {isEditing && <span className="text-muted">(Leave empty to keep existing images)</span>}</label>
              <input type="file" name="images" multiple accept="image/*" className="form-input" onChange={(e) => setImages(e.target.files)} required={!isEditing} />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn btn-primary" style={{flex: 1}} disabled={!user.isApproved}>
                {isEditing ? 'Update Product' : 'Add Product'}
              </button>
              {isEditing && (
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setIsEditing(false);
                  setEditingId(null);
                  setFormData({ name: '', description: '', price: '', stock: '' });
                  setImages(null);
                }}>Cancel</button>
              )}
            </div>
          </form>
        </div>
      </div>
      
      <div className="col-span-2">
        <h3 className="mb-4">My Products</h3>
        <div className="grid grid-cols-2 gap-4">
          {products.map(product => (
            <div key={product.id} className="card">
              {product.image_url && <img src={product.image_url} alt={product.name} style={{width: '100%', height: '150px', objectFit: 'cover', borderRadius: '4px', marginBottom: '1rem'}} />}
              <h4 className="card-title">{product.name}</h4>
              <p className="text-muted mb-2">{product.description}</p>
              <div className="flex justify-between items-center mt-4 mb-4">
                <span className="font-bold text-secondary">{Number(product.price).toFixed(4)} ETH</span>
                <span className="badge badge-pending">Stock: {product.stock}</span>
              </div>
              <div className="flex gap-2">
                <button className="btn btn-secondary" style={{flex: 1, padding: '0.4rem', fontSize: '0.9rem'}} onClick={() => handleEdit(product)}>Edit</button>
                <button className="btn btn-danger" style={{flex: 1, padding: '0.4rem', fontSize: '0.9rem'}} onClick={() => handleDelete(product.id)}>Delete</button>
              </div>
            </div>
          ))}
          {products.length === 0 && <p>You haven't listed any products yet.</p>}
        </div>
      </div>
    </div>
  );
};

export default ManageProducts;
