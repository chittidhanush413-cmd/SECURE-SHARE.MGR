
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password_hash: {
        type: String,
        required: true,
        select: false
    },

    resetPasswordToken: {
        type: String,
        default: null,
        select: false
    },

    resetPasswordExpires: {
        type: Date,
        default: null,
        select: false
    },

    created_at: {
        type: Date,
        default: Date.now
    }
});

userSchema.set('toJSON', {
    virtuals: true,

    transform: (_, ret) => {
        delete ret._id;
        delete ret.__v;
        delete ret.password_hash;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpires;

        return ret;
    }
});

module.exports = mongoose.model('User', userSchema);
