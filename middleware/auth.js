// middleware/auth.js

module.exports = function (req, res, next) {
  if (req.session && req.session.user) {
    // User is logged in → proceed
    return next();
  } else {
    // Save the original requested URL so we can redirect after login
    req.session.redirectTo = req.originalUrl;

    // Redirect to login with message
    return res.redirect('/user/login?message=' + encodeURIComponent('Please log in first.'));
  }
};


