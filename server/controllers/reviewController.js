const asyncHandler = require('../middlewares/asyncHandler');
const Review = require('../models/Review');

// @desc    Get all reviews
// @route   GET /api/reviews
// @access  Public
const getReviews = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const count = await Review.countDocuments({});

  const reviews = await Review.find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip);

  res.json({
    reviews,
    page,
    pages: Math.ceil(count / limit),
    total: count,
  });
});

// @desc    Create a review
// @route   POST /api/reviews
// @access  Public (or Private if you require login)
const createReview = asyncHandler(async (req, res) => {
  const { name, rating, title, comment } = req.body;

  if (!name || !rating || !title || !comment) {
    res.status(400);
    throw new Error('Please provide all fields');
  }

  const review = await Review.create({
    name,
    rating,
    title,
    comment,
    user: req.user ? req.user._id : null, // If auth middleware is used
  });

  res.status(201).json(review);
});

module.exports = {
  getReviews,
  createReview,
};
