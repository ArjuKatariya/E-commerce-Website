// Placeholder for admin.js
// middleware/admin.js

module.exports = function (req, res, next) {
  if (req.session && req.session.userId && req.session.isAdmin === true) {
    // User is logged in and admin
    next();
  } else {
    // Not authorized as admin
    return res.status(403).send('Access denied. Admins only.');
    
    // Or redirect to a no-access page
    // return res.redirect('/no-access');
  }
};
