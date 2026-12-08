const tripRepo = require('../repositories/trip.repository');
const chatRepo = require('../repositories/chat.repository');
const groqService = require('../services/groq.service');
const db = require('../config/db');
const logger = require('../config/logger');

const logAiUsage = async (userId, endpointType, status, responseTimeMs, errorCategory = null) => {
  try {
    const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
    await db.query(
      `INSERT INTO ai_usage_logs (user_id, endpoint_type, model, status, response_time_ms, error_category)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId || null, endpointType, model, status, responseTimeMs, errorCategory]
    );
  } catch {
    // Non-blocking metrics logging
  }
};

const getTrips = async (req, res, next) => {
  try {
    const trips = await tripRepo.findAllByUser(req.user.id, req.query);
    res.json({ trips });
  } catch (err) {
    next(err);
  }
};

const getTripById = async (req, res, next) => {
  try {
    const trip = await tripRepo.findByIdAndUser(req.params.id, req.user.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found.' });
    res.json({ trip });
  } catch (err) {
    next(err);
  }
};

const createTrip = async (req, res, next) => {
  try {
    const { days = [], destinations = [], ...tripData } = req.body;
    const trip = await tripRepo.createTripWithItinerary(req.user.id, tripData, days, destinations);
    logger.info('Trip created', { userId: req.user.id, tripId: trip.id });
    res.status(201).json({ trip });
  } catch (err) {
    next(err);
  }
};

const updateTrip = async (req, res, next) => {
  try {
    const updated = await tripRepo.updateTrip(req.params.id, req.user.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Trip not found.' });
    logger.info('Trip updated', { userId: req.user.id, tripId: updated.id });
    res.json({ trip: updated });
  } catch (err) {
    next(err);
  }
};

const deleteTrip = async (req, res, next) => {
  try {
    const deleted = await tripRepo.deleteTrip(req.params.id, req.user.id);
    if (!deleted) return res.status(404).json({ error: 'Trip not found.' });
    logger.info('Trip deleted', { userId: req.user.id, tripId: deleted.id });
    res.json({ message: 'Trip deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

const planManualTrip = async (req, res, next) => {
  try {
    const {
      destination,
      start_date,
      end_date,
      travellers,
      budget,
      currency = 'INR',
      preferences = [],
      description = '',
    } = req.body;

    const start = new Date(start_date);
    const end = new Date(end_date);
    const duration = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1);

    const startMs = Date.now();
    let itinerary;
    try {
      itinerary = await groqService.generateItinerary({
        destination,
        start_date,
        end_date,
        duration,
        travellers,
        budget,
        currency,
        preferences,
        description,
      });
      await logAiUsage(req.user.id, 'MANUAL', 'SUCCESS', Date.now() - startMs);
    } catch (aiErr) {
      await logAiUsage(req.user.id, 'MANUAL', 'FAILED', Date.now() - startMs, aiErr.message?.slice(0, 90));
      throw aiErr;
    }

    res.json({
      planning_method: 'MANUAL',
      trip_overview: {
        title: itinerary.title || `${duration}-Day Trip to ${destination}`,
        destination,
        start_date,
        end_date,
        duration,
        travellers,
        budget,
        currency,
        preferences,
        description,
      },
      itinerary,
    });
  } catch (err) {
    next(err);
  }
};

const planChatTrip = async (req, res, next) => {
  try {
    const { message, conversation_id = 'default' } = req.body;
    const history = await chatRepo.getHistory(req.user.id, conversation_id);
    await chatRepo.saveMessage(req.user.id, conversation_id, 'user', message);

    const startMs = Date.now();
    let aiResult;
    try {
      aiResult = await groqService.processChatMessage(history, message);
      await logAiUsage(req.user.id, 'CHATBOT', 'SUCCESS', Date.now() - startMs);
    } catch (aiErr) {
      await logAiUsage(req.user.id, 'CHATBOT', 'FAILED', Date.now() - startMs, aiErr.message?.slice(0, 90));
      throw aiErr;
    }
    await chatRepo.saveMessage(req.user.id, conversation_id, 'assistant', aiResult.reply);

    res.json({
      conversation_id,
      planning_method: 'CHATBOT',
      ...aiResult,
    });
  } catch (err) {
    next(err);
  }
};

const generateItineraryOnly = async (req, res, next) => {
  try {
    const startMs = Date.now();
    try {
      const itinerary = await groqService.generateItinerary(req.body);
      await logAiUsage(req.user.id, 'DIRECT', 'SUCCESS', Date.now() - startMs);
      res.json({ itinerary });
    } catch (aiErr) {
      await logAiUsage(req.user.id, 'DIRECT', 'FAILED', Date.now() - startMs, aiErr.message?.slice(0, 90));
      throw aiErr;
    }
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getTrips,
  getTripById,
  createTrip,
  updateTrip,
  deleteTrip,
  planManualTrip,
  planChatTrip,
  generateItineraryOnly,
};
