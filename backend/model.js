import { Schema, model } from 'mongoose';
const Room = model('Room', new Schema({
  no: { type: Number, 
    unique: true, 
    required: true },

  type: { type: String,
     required: true },
  rate: { type: Number, 
    required: true },
  hk:
   { type: String, enum: ['clean', 'dirty', 'maintenance'],
     default: 'clean' }
}));

const Reservation = model('Reservation', new Schema({
  guest: { type: String,
     required: true,
      trim: true },

  phone: { type: String,
     default: '' },

  room: { type: Number, 
    required: true },

  checkIn: { type: String, 
        required: true },   // YYYY-MM-DD

  checkOut: { type: String,
     required: true },

  nationality:
   { type: String,
     default: '', 
     trim: true },

  idNumber:
   { type: String,
     default: '',
      trim: true },       // passport / IC number

  specialRequest:
   { type: String,
     default: '', 
     trim: true },

  email:
   { type: String,
     default: '',
      trim: true, 
      lowercase: true },

  adults:
   { type: Number,
     default: 1,
      min: 1 },

  children:
   { type: Number,
     default: 0,
      min: 0 },

  arrivalTime:
   { type: String, 
    default: '' },                // expected arrival, HH:MM

  mealPlan: 
  { type: String, enum: ['RO', 'BB', 'HB', 'FB'], 
    default: 'RO' },

  checkInTime: 
  { type: String, 
    default: '14:00' },           // HH:MM

  checkOutTime: 
  { type: String, 
    default: '12:00' },          // HH:MM
    
  services: {
    breakfast: { type: Boolean, default: false },
    lunch: { type: Boolean, default: false },
    dinner: { type: Boolean, default: false },
    airport: { type: Boolean, default: false },
    laundry: { type: Boolean, default: false },
    pool: { type: Boolean, default: false },
    spa: { type: Boolean, default: false },
    lounge: { type: Boolean, default: false }
  },


  status: { type: String,
     enum: ['Reserved', 'In-house', 'Checked-out', 'Cancelled'],
      default: 'Reserved' }
}, { timestamps: true }));

const User = model('User', new Schema({
  name: { type: String, 
    required: true,
     trim: true },

  email: { type: String,
     required: true,
      unique: true,
       lowercase: true,
        trim: true },

  password: { type: String,
     required: true },  
       // bcrypt hash, never the plain password
  role: { type: String,
     enum: ['admin', 'staff'],
      default: 'staff' }
}, { timestamps: true }));
export { Room, Reservation, User };