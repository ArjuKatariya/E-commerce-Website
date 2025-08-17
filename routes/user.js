const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

// ---------------------- Dashboard & Product ----------------------

// Redirect /user/product → dashboard
router.get('/product', (req, res) => {
  res.redirect('/user/dashboard');
});

// Single product detail
router.get('/product/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).send('Product not found');
    res.render('user/product', { product });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// All products dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const products = await Product.find();
    res.render('user/dashboard', { products, message: req.query.message || null });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

// ---------------------- Orders ----------------------
router.get('/orders', authMiddleware, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.session.user.id }) // filter by logged-in user
      .populate('items.product')
      .sort({ createdAt: -1 });

    res.render('user/orders', { orders });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});


// ---------------------- Auth ----------------------

// Show login page
router.get('/login', (req, res) => {
  res.render('user/login', { message: req.query.message || null });
});

// Show register page
router.get('/register', (req, res) => {
  res.render('user/register', { message: req.query.message || null });
});

// LOGIN ROUTE
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.redirect('/user/login?message=' + encodeURIComponent('No account found. Please register first.'));
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.redirect('/user/login?message=' + encodeURIComponent('Invalid email or password.'));
    }

    // Store session
    req.session.user = {
      id: user._id,
      name: user.name,
      role: user.role
    };

    // If logging in during place order
    if (req.session.redirectTo) {
      const redirectUrl = req.session.redirectTo;
      req.session.redirectTo = null; // clear after use
      return res.redirect(redirectUrl); // go back to place-order route
    }

    // Normal login → dashboard
    res.redirect('/user/dashboard?message=' + encodeURIComponent('Login successful!'));

  } catch (error) {
    console.error(error);
    res.redirect('/user/login?message=' + encodeURIComponent('Something went wrong.'));
  }
});

// REGISTER ROUTE
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.redirect('/register?message=' + encodeURIComponent('Email already registered. Please log in.'));
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      email,
      password: hashedPassword
    });

    await newUser.save();

    res.redirect('/user/login?message=' + encodeURIComponent('Registration successful! Please log in.'));
  } catch (error) {
    console.error(error);
    res.redirect('/user/register?message=' + encodeURIComponent('Something went wrong.'));
  }
});

// ---------------------- Cart ----------------------

// Add to cart
router.post('/cart/add/:id', async (req, res) => {
  try {
    const productId = req.params.id;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).send('Product not found');

    if (!req.session.cart) req.session.cart = [];

    const existingItem = req.session.cart.find(
      item => item.product._id.toString() === product._id.toString()
    );

    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      req.session.cart.push({ product, quantity: 1 });
    }

    res.redirect('/user/cart');
  } catch (err) {
    console.error('Add to cart error:', err.message);
    res.status(500).send('Server Error');
  }
});

// Remove from cart
router.post('/cart/remove/:id', (req, res) => {
  const productId = req.params.id;
  if (!req.session.cart) req.session.cart = [];

  req.session.cart = req.session.cart.filter(
    item => item.product._id.toString() !== productId.toString()
  );

  res.redirect('/user/cart');
});

// Show cart
router.get('/cart', (req, res) => {
  const cart = req.session.cart || [];
  res.render('user/cart', { cart });
});

// ---------------------- Place Order ----------------------
router.post('/place-order', (req, res, next) => {
  if (!req.session.user) {
    req.session.redirectTo = '/user/place-order'; // remember this route
    return res.redirect('/user/login?message=' + encodeURIComponent('Please log in to place your order.'));
  }
  next();
}, async (req, res) => {
  try {
    const cart = req.session.cart || [];
    if (cart.length === 0) return res.redirect('/user/cart');

    const order = new Order({
      items: cart.map(item => ({
        product: item.product._id,
        quantity: item.quantity,
        price: item.product.price
      })),
      totalAmount: cart.reduce((sum, item) => sum + item.quantity * item.product.price, 0),
      createdAt: new Date(),
      user: req.session.user.id
    });

    await order.save();
    req.session.cart = [];

    res.render('user/notification', {
      message: 'Your order has been placed successfully!'
    });
  } catch (err) {
    console.error('Place Order error:', err.message);
    res.status(500).send('Server Error');
  }
});

router.get('/payment', authMiddleware, (req, res) => {
    const cart = req.session.cart || []; // get cart from session
    res.render('user/payment', { cart }); // pass cart to EJS
});

module.exports = router;
