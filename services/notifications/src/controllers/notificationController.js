export function createNotificationController(s) {
  const uid = (req) => req.user.id;
  return {
    list: async (req, res) => res.json(await s.list(uid(req), req.query.unread === 'true')),
    markRead: async (req, res) => res.json(await s.markRead(req.params.id, uid(req))),
    markAllRead: async (req, res) => { await s.markAllRead(uid(req)); res.status(204).end(); },
    remove: async (req, res) => { await s.remove(req.params.id, uid(req)); res.status(204).end(); },
  };
}
