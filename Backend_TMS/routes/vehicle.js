const express = require('express');
const router = express.Router();
const Vehicle = require('../models/vehicle');

// POST: Add new vehicle
router.post('/vehicle', async (req, res) => {
    try {
        const {
            vehicleNumber,
            vehicleType,
            vehicleName,
            permitNo,
            permitExpireDate,
            licenseExpireDate,
            insuaranceExpireDate,
            gpsRenewalDate
        } = req.body;

        const existingVehicle = await Vehicle.findOne({ vehicleNumber });
        if (existingVehicle) {
            return res.status(400).json({ message: 'Vehicle already exists with this number' });
        }

        const newVehicle = new Vehicle({
            vehicleNumber,
            vehicleType,
            vehicleName,
            permitNo,
            permitExpireDate,
            licenseExpireDate,
            insuaranceExpireDate,
            gpsRenewalDate
        });

        await newVehicle.save();
        res.status(201).json({ message: 'Vehicle added successfully', vehicle: newVehicle });
    } catch (error) {
        console.error('Error adding vehicle:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET: List all vehicles
router.get('/vehicles', async (req, res) => {
    try {
        const vehicles = await Vehicle.find().sort({ createdAt: -1 });
        res.status(200).json(vehicles);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// PUT: Update vehicle by id
router.put('/vehicle/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const {
            vehicleNumber,
            vehicleType,
            vehicleName,
            permitNo,
            permitExpireDate,
            licenseExpireDate,
            insuaranceExpireDate,
            gpsRenewalDate
        } = req.body;

        // Check if vehicleNumber is being updated to an existing one
        const vehicleWithSameNumber = await Vehicle.findOne({
            vehicleNumber,
            _id: { $ne: id }
        });
        if (vehicleWithSameNumber) {
            return res.status(400).json({ message: 'Another vehicle with this number already exists' });
        }

        const updatedVehicle = await Vehicle.findByIdAndUpdate(
            id,
            {
                vehicleNumber,
                vehicleType,
                vehicleName,
                permitNo,
                permitExpireDate,
                licenseExpireDate,
                insuaranceExpireDate,
                gpsRenewalDate
            },
            { new: true, runValidators: true }
        );

        if (!updatedVehicle) {
            return res.status(404).json({ message: 'Vehicle not found' });
        }

        res.status(200).json({ message: 'Vehicle updated successfully', vehicle: updatedVehicle });
    } catch (error) {
        console.error('Error updating vehicle:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// DELETE: Delete vehicle by id
router.delete('/vehicle/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const deletedVehicle = await Vehicle.findByIdAndDelete(id);

        if (!deletedVehicle) {
            return res.status(404).json({ message: 'Vehicle not found' });
        }

        res.status(200).json({ message: 'Vehicle deleted successfully' });
    } catch (error) {
        console.error('Error deleting vehicle:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
