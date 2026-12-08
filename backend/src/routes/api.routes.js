const express = require('express');
const router = express.Router();
const tripController = require('../controllers/trip.controller');
const subController = require('../controllers/subresource.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

router.use(authenticateToken);

// AI
router.post('/ai/generate-itinerary', tripController.generateItineraryOnly);

// Destinations
router.put('/destinations/:id', subController.updateDestination);
router.delete('/destinations/:id', subController.deleteDestination);

// Itinerary Activities
router.put('/itinerary/:id', subController.updateItineraryActivity);
router.delete('/itinerary/:id', subController.deleteItineraryActivity);

// Notes
router.put('/notes/:id', subController.updateNote);
router.delete('/notes/:id', subController.deleteNote);

// Chat History
router.get('/chat/history/:conversationId', subController.getChatHistory);
router.delete('/chat/history/:conversationId', subController.deleteChatHistory);

// User Reports & Feedback
router.post('/reports', subController.submitReport);
router.get('/reports/my', subController.getMyReports);

module.exports = router;
