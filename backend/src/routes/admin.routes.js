const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authenticateToken, requireAdmin } = require('../middleware/auth.middleware');

router.use(authenticateToken, requireAdmin);

// Dashboard & Analytics
router.get('/dashboard/stats', adminController.getDashboardStats);
router.get('/dashboard/users-chart', adminController.getUsersChart);
router.get('/dashboard/trips-chart', adminController.getTripsChart);
router.get('/dashboard/destinations', adminController.getPopularDestinations);
router.get('/dashboard/ai-usage', adminController.getAiUsageAnalytics);

// User Management
router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUserDetails);
router.patch('/users/:id/status', adminController.updateUserStatus);
router.delete('/users/:id', adminController.deleteUser);

// Trip Management
router.get('/trips', adminController.getAllTrips);
router.get('/trips/:id', adminController.getAdminTripById);
router.delete('/trips/:id', adminController.deleteAdminTrip);

// Itinerary Management
router.get('/itineraries', adminController.getAllItineraries);
router.get('/itineraries/:id', adminController.getAdminTripById);
router.delete('/itineraries/:id', adminController.deleteItineraryByTripId);

// Reports & Feedback
router.get('/reports', adminController.getReports);
router.patch('/reports/:id/status', adminController.updateReportStatus);

// Activity Logs
router.get('/activity-logs', adminController.getActivityLogs);

// System Monitoring
router.get('/system/health', adminController.getSystemHealth);
router.get('/system/errors', adminController.getSystemErrors);

// Admin Profile & Settings
router.get('/profile', adminController.getAdminProfile);
router.put('/profile', adminController.updateAdminProfile);
router.put('/profile/password', adminController.changeAdminPassword);
router.post('/logout', adminController.adminLogout);

module.exports = router;
