const jwt = require('jsonwebtoken');
const NodeCache = require('node-cache');
const asyncHandler = require('./asyncHandler');
const User = require('../models/User');
const AppError = require('../utils/appError');

const userCache = new NodeCache({ stdTTL: 60 }); // Cache user sessions for 60 seconds

// Why: Protect routes that require authentication.
// Verify the JWT and attach the user object to the request.
const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Check cache for user session
      const cachedUser = userCache.get(decoded.id);

      if (cachedUser !== undefined) {
        // Cache hit
        req.user = cachedUser ? User.hydrate(cachedUser) : null;
      } else {
        // Fetch user and attach to request. Exclude password.
        // Use .lean() for faster performance (returns plain object instead of Mongoose document)
        const user = await User.findById(decoded.id).select('-password').lean();

        // Cache the user object (or null if not found)
        userCache.set(decoded.id, user || null);

        req.user = user ? User.hydrate(user) : null;
      }

      next();
    } catch (error) {
      console.error(error);
      throw new AppError('Not authorized, token failed', 401);
    }
  }

  if (!token) {
    throw new AppError('Not authorized, no token', 401);
  }
});

// Why: Restrict access to admin users only.
const admin = (req, res, next) => {
  if (req.user && req.user.isAdmin) {
    next();
  } else {
    throw new AppError('Not authorized as an admin', 403);
  }
};

module.exports = { protect, admin };
