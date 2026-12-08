const express = require('express');
const router = express.Router();
const tripController = require('../controllers/trip.controller');
const subController = require('../controllers/subresource.controller');
const { authenticateToken } = require('../middleware/auth.middleware');
const { manualTripValidator, chatTripValidator } = require('../validators/trip.validator');
const { validateRequest } = require('../middleware/validate.middleware');

router.use(authenticateToken);

router.get('/', tripController.getTrips);
router.post('/', tripController.createTrip);
router.post('/manual', manualTripValidator, validateRequest, tripController.planManualTrip);
router.post('/chat', chatTripValidator, validateRequest, tripController.planChatTrip);

router.get('/:id', tripController.getTripById);
router.put('/:id', tripController.updateTrip);
router.delete('/:id', tripController.deleteTrip);

// Nested trip resources
router.get('/:id/destinations', subController.getDestinations);
router.post('/:id/destinations', subController.addDestination);
router.get('/:id/itinerary', subController.getItinerary);
router.post('/:id/itinerary', subController.addItineraryActivity);
router.get('/:id/notes', subController.getNotes);
router.post('/:id/notes', subController.addNote);

module.exports = router;
