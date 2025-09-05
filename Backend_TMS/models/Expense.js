const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
    date: {
        type: Date,
        required: true,
        default: Date.now
    },
    serviceType: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    vehicle: {
        type: String,
        ref: 'Vehicle',
        required: true
    },
    nextServiceKm: {
        type: Number,
        min: 0
    },
    lastServiceDate: {
        type: Date
    },
    serviceRecords: {
        type: String
    },
    isMonthlyDeducted: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

module.exports = mongoose.model('Expense', expenseSchema);
