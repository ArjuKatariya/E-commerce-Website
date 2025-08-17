const express = require('express');
const router = express.Router();

const Product = require('../models/Product');

const Order = require('../models/Order'); // ✅ Added this line

// For simplicity, hardcoded admin credentials (replace with DB later)
const adminUser = {
  username: 'admin',
  password: 'admin123'
};

// Middleware to protect admin routes
function isAdminLoggedIn(req, res, next) {
  if (req.session && req.session.admin) {
    next();
  } else {
    res.redirect('/admin/login');
  }
}

// Admin login GET
router.get('/login', (req, res) => {
  res.render('admin/login', { error: null });
});

// Admin login POST
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (username === adminUser.username && password === adminUser.password) {
    req.session.admin = username;
    res.redirect('/admin/dashboard');
  } else {
    res.render('admin/login', { error: 'Invalid username or password' });
  }
});

// Admin dashboard (protected)
router.get('/dashboard', isAdminLoggedIn, (req, res) => {
  res.render('admin/dashboard');
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/admin/login');
});

// Show add product form (protected)
router.get('/add-product', isAdminLoggedIn, (req, res) => {
  res.render('admin/add-product');
});

// Handle add product POST
router.post('/add-product', isAdminLoggedIn, async (req, res) => {
  const { name, price, description, imageUrl } = req.body;
  try {
    const newProduct = new Product({ name, price, description, imageUrl });
    await newProduct.save();
    res.redirect('/admin/dashboard');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error adding product');
  }
});


const User = require('../models/User'); // ✅ Make sure the path and filename match

// View customers
router.get('/view-customers', async (req, res) => {
  try {
    const customers = await User.find({ role: 'user' });
    res.render('admin/view-customers', { customers });
  } catch (error) {
    console.error('Error fetching customers:', error);
    res.render('admin/view-customers', { customers: [], error: 'Error fetching customer' });
  }
});

// View orders (protected)
router.get('/view-orders', isAdminLoggedIn, async (req, res) => {
  try {
    const orders = await Order.find().populate('items.product').sort({ createdAt: -1 });
    res.render('admin/view-orders', { orders });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error fetching orders');
  }
});

module.exports = router;
