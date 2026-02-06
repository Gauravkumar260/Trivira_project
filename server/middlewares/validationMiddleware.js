const { check, validationResult } = require('express-validator');
const AppError = require('../utils/appError');

const validateProduct = [
  check('name', 'Name is required').not().isEmpty(),
  check('image', 'Image is required').not().isEmpty(),
  check('brand', 'Brand is required').not().isEmpty(),
  check('category', 'Category is required').not().isEmpty(),
  check('description', 'Description is required').not().isEmpty(),
  check('price', 'Price is required and must be a number').isNumeric(),
  check('countInStock', 'Count in stock is required and must be a number').isNumeric(),
];

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // Collect all error messages
    const messages = errors.array().map(err => err.msg).join(', ');
    return next(new AppError(messages, 400));
  }
  next();
};

module.exports = {
  validateProduct,
  handleValidationErrors,
};
