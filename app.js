const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const session = require('express-session');

const authMiddleware = require('./middleware/auth');
const adminMiddleware = require('./middleware/admin');

const app = express();

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/yourdbname', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected'))
.catch(err => console.error('MongoDB connection error:', err));

// Session middleware (must come before routes)
app.use(session({
  secret: 'your_secret_key',  // Use a strong secret in production
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // Set true if using HTTPS
}));

// Middleware to parse POST data
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Set view engine and views folder
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files from public folder
app.use(express.static(path.join(__dirname, 'public')));

// Import Mongoose models
const Product = require('./models/Product');
const Order = require('./models/Order');

// Home page route
app.get('/', (req, res) => {
  res.render('user/home');
});

// Dashboard route - fetch all products from DB
app.get('/user/dashboard', async (req, res) => {
  try {
    const products = await Product.find();
    res.render('user/dashboard', { products });
  } catch (err) {
    console.error('Error fetching products:', err);
    res.status(500).send('Server error');
  }
});

// Cart page route - uses real cart from session
app.get('/user/cart', (req, res) => {
  const cart = req.session.cart || [];
  res.render('user/cart', { cart });
});

// User and admin routes
const userRoutes = require('./routes/user');
const adminRoutes = require('./routes/admin');

app.use('/user', userRoutes);
app.use('/admin', adminRoutes);

// Orders page - fetch orders with product details
app.get('/user/orders', async (req, res) => {
  try {
    const orders = await Order.find().populate('items.product').sort({ createdAt: -1 });
    res.render('user/orders', { orders });
  } catch (err) {
    console.error('Error fetching orders:', err);
    res.status(500).send('Server error');
  }
});

// Payment page route
app.get('/user/payment', (req, res) => {
  res.render('user/payment');
});

// Notification page route
app.get('/user/notification', (req, res) => {
  res.render('user/notification');
});

// ====================
// Place Order Route
// ====================
app.post('/order/place', authMiddleware, async (req, res) => {
  try {
    // Check if cart exists in session
    const cart = req.session.cart;
    if (!cart || cart.length === 0) {
      return res.status(400).send('Your cart is empty. Add products before placing order.');
    }

    // Sample order data structure - adapt as per your Order model
    const orderData = {
      user: req.session.userId,  // Assuming userId stored in session on login
      items: cart.map(item => ({
        product: item.productId,
        quantity: item.quantity,
      })),
      totalAmount: cart.reduce((acc, item) => acc + item.price * item.quantity, 0),
      createdAt: new Date()
    };

    // Save order to DB
    const newOrder = new Order(orderData);
    await newOrder.save();

    // Clear user's cart from session after placing order
    req.session.cart = [];

    // Send success message or redirect to orders page
    res.send('Order placed successfully!');
    // Or you can do: res.redirect('/user/orders');
  } catch (error) {
    console.error('Error placing order:', error);
    res.status(500).send('Server error while placing order');
  }
});

// Admin dashboard route protected by adminMiddleware
app.get('/admin/dashboard', adminMiddleware, (req, res) => {
  res.send('Welcome Admin!');
});

// Start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
