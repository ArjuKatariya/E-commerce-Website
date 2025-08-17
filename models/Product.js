// Placeholder for Product.js
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  imageUrl:String,
  price: { type: Number, required: true },
  description: String
});

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
