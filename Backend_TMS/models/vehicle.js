const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
    vehicleNumber: { type: String, required: true, unique: true },
    vehicleType: { type: String, required: true },
    vehicleName: { type: String, required: true },
    permitNo: { type: String, required: true },
    permitExpireDate: { type: Date, required: true },
    licenseExpireDate: { type: Date, required: true },
    insuaranceExpireDate: { type: Date, required: true },
    gpsRenewalDate: { type: Date } // Optional field
}, { timestamps: true });

// ✅ Prevent OverwriteModelError when model is already compiled
module.exports = mongoose.models.Vehicle || mongoose.model('Vehicle', vehicleSchema);
