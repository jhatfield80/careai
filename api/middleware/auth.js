const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'alliancewcs-secret-2026';

const auth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }
    
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

const audit = (action) => {
  return async (req, res, next) => {
    // Audit logging middleware
    try {
      // Log the action for audit purposes
      console.log(`Audit: User ${req.user?.id} performed ${action} at ${new Date().toISOString()}`);
      next();
    } catch (error) {
      console.error('Audit middleware error:', error);
      next(); // Continue even if audit logging fails
    }
  };
};

module.exports = { auth, audit };