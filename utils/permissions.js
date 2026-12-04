function canEditTask(user_id, task, membership, isAssignee) {
  return Boolean(
    membership &&
      (isProjectOwner(membership) ||
        task.user_id === user_id ||
        isAssignee),
  );
}

function isProjectOwner(membership) {
  return membership?.role === "owner";
}

function canModifyAnotherAdmin(requestingUser, targetUser) {
  if (requestingUser?.role !== "admin" || !targetUser) return false;
  if (targetUser.role !== "admin") return true;
  return requestingUser.id != null &&
    targetUser.id != null &&
    requestingUser.id === targetUser.id;
}

module.exports = {
  canEditTask,
  isProjectOwner,
  canModifyAnotherAdmin,
};
