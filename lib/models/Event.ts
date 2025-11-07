import mongoose from 'mongoose';
import Profile from './Profile';

const EventLogSchema = new mongoose.Schema({
  field: String,
  previousValue: mongoose.Schema.Types.Mixed,
  newValue: mongoose.Schema.Types.Mixed,
  timestamp: {
    type: Date,
    default: Date.now
  },
  timezone: String,
  updatedBy: String
}, { _id: false });

const EventSchema = new mongoose.Schema({
  profiles: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Profile',
    required: [true, 'At least one profile is required']
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Profile',
    required: false
  },
  timezone: {
    type: String,
    required: [true, 'Timezone is required']
  },
  startDateTime: {
    type: Date,
    required: [true, 'Start date and time is required']
  },
  endDateTime: {
    type: Date,
    required: [true, 'End date and time is required']
  },
  updateLogs: [EventLogSchema]
}, {
  timestamps: true
});

EventSchema.pre('save', function(next) {
  if(this.endDateTime <= this.startDateTime) {
    next(new Error('End date must be after start date'));
  } else {
    next();
  }
});

const Event = mongoose.models.Event || mongoose.model('Event', EventSchema);
export default Event;