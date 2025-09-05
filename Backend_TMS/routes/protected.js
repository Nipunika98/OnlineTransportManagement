const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');

// Route accessible to all authenticated users
router.get('/user-data', authenticate, (req, res) => {
    res.json({ 
        message: 'User data accessed successfully',
        user: req.user 
    });
});

// Route only accessible to managers and admins
router.get('/manager-data', authenticate, authorize(['manager', 'admin']), (req, res) => {
    res.json({ 
        message: 'Manager data accessed successfully',
        user: req.user 
    });
});

// Route only accessible to admins
router.get('/admin-data', authenticate, authorize('admin'), (req, res) => {
    res.json({ 
        message: 'Admin data accessed successfully',
        user: req.user 
    });
});

module.exports = router;