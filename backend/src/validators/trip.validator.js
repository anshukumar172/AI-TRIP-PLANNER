const { body } = require('express-validator');

const manualTripValidator = [
  body('destination').trim().notEmpty().withMessage('Destination is required'),
  body('start_date').isISO8601().withMessage('Valid start date is required'),
  body('end_date')
    .isISO8601()
    .withMessage('Valid end date is required')
    .custom((value, { req }) => new Date(value) >= new Date(req.body.start_date))
    .withMessage('End date must not be earlier than start date'),
  body('travellers').isInt({ min: 1 }).withMessage('Travellers must be at least 1'),
  body('budget').isFloat({ min: 0 }).withMessage('Budget must be a non-negative number'),
];

const chatTripValidator = [
  body('message').trim().notEmpty().withMessage('Message is required'),
  body('conversation_id').optional().isString(),
];

module.exports = { manualTripValidator, chatTripValidator };
