import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    body: String,
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
    readAt: Date,
    eventId: { type: String, index: true },
  },
  { timestamps: true, toJSON: { versionKey: false, transform: (_, r) => { r.id = r._id.toString(); delete r._id; return r; } } },
);
schema.index({ userId: 1, eventId: 1 }, { unique: true, sparse: true });

export const Notification = mongoose.model('Notification', schema);

export const notificationModel = {
  list: (userId, unreadOnly) => Notification.find({ userId, ...(unreadOnly ? { readAt: null } : {}) }).sort({ createdAt: -1 }).limit(100),
  findById: (id) => (mongoose.isValidObjectId(id) ? Notification.findById(id) : null),
  /** Idempotente: o mesmo evento não gera duas notificações para a mesma pessoa. */
  createMany: (items) => Notification.insertMany(items, { ordered: false }).catch((err) => (err.code === 11000 ? [] : Promise.reject(err))),
  markRead: (id) => Notification.findByIdAndUpdate(id, { readAt: new Date() }, { new: true }),
  markAllRead: (userId) => Notification.updateMany({ userId, readAt: null }, { readAt: new Date() }),
  remove: (id) => Notification.findByIdAndDelete(id),
  removeByUser: (userId) => Notification.deleteMany({ userId }),
};
