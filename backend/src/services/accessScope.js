import { AppError } from "../utils/AppError.js";

export const ROLES = {
  SALESMAN: "salesman",
  TEAM_LEADER: "team_leader",
  AGM: "agm",
  ADMIN: "admin"
};

export const canAccessAll = (user) => [ROLES.ADMIN, ROLES.AGM].includes(user.role);

export const buildScopedQuery = (user, { userField = "user", salesmanField = "salesman", teamField = "team" } = {}) => {
  if (canAccessAll(user)) return {};

  if (user.role === ROLES.TEAM_LEADER) {
    if (!user.team) return { _id: null };
    return { [teamField]: user.team._id || user.team };
  }

  return {
    $or: [{ [userField]: user._id }, { [salesmanField]: user._id }]
  };
};

export const scopedUserIds = async (user, UserModel) => {
  if (canAccessAll(user)) return null;

  if (user.role === ROLES.TEAM_LEADER) {
    const members = await UserModel.find({ team: user.team?._id || user.team }).select("_id");
    return members.map((member) => member._id);
  }

  return [user._id];
};

export const assertSalesmanAccess = (requestUser, targetUserId) => {
  if (canAccessAll(requestUser)) return;

  if (requestUser.role === ROLES.TEAM_LEADER) return;

  if (String(requestUser._id) !== String(targetUserId)) {
    throw new AppError("You can only access your own records", 403);
  }
};
