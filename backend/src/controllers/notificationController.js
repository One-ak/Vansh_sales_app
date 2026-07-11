import { Notification } from "../models/Notification.js";
import { canAccessAll, ROLES } from "../services/accessScope.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const notificationScope = (user) => {
  if (canAccessAll(user)) return {};
  if (user.role === ROLES.TEAM_LEADER) return { $or: [{ team: user.team?._id || user.team }, { user: user._id }] };
  return { user: user._id };
};

export const createNotification = asyncHandler(async (req, res) => {
  const { user, team, title, message, type } = req.body;

  if (!title || !message) {
    throw new AppError("Title and message are required", 400);
  }

  const notification = await Notification.create({
    user,
    team,
    title,
    message,
    type
  });

  res.status(201).json({ notification });
});

export const listNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find(notificationScope(req.user))
    .populate("user", "name employeeId")
    .populate("team", "name code")
    .sort({ createdAt: -1 })
    .limit(100);

  res.json({ notifications });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, ...notificationScope(req.user) },
    { readAt: new Date() },
    { new: true }
  );

  if (!notification) throw new AppError("Notification not found", 404);

  res.json({ notification });
});
