const projectMembersDatabase = require("../repository/projectMembersDatabase");
const projectsDatabase = require("../repository/projectsDatabase");
const usersDatabase = require("../repository/usersDatabase");
const { isUniqueViolation } = require("../utils/databaseErrors");

async function getMembership(project_id, user_id) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[projectMemberService] getMembership",
  );
  const project = await projectsDatabase.getOneProject(project_id);
  if (!project) {
    return { success: false, error: "Project Not Exist" };
  }
  const membership = await projectMembersDatabase.getMembership(
    project_id,
    user_id,
  );
  if (!membership) {
    return { success: false, error: "Forbidden Not Member Of That Project" };
  }
  return {
    success: true,
    value: {
      ...membership,
      permissions: {
        is_owner: membership.role === "owner",
        can_manage_members: membership.role === "owner",
        can_edit_project: membership.role === "owner",
      },
    },
  };
}

async function addMemberToProject(
  project_id,
  target_user_id,
  new_role,
  requesting_user_id,
) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[projectMemberService] addMemberToProject",
  );
  const project = await projectsDatabase.getOneProject(project_id);
  if (!project) {
    return { success: false, error: "Project Not Exist" };
  }
  const requester_membership = await projectMembersDatabase.getMembership(
    project_id,
    requesting_user_id,
  );
  if (!requester_membership || requester_membership.role !== "owner") {
    return {
      success: false,
      error: "Forbidden Only Owner Can Add Member To That Project",
    };
  }
  const target_user = await usersDatabase.getUserById(target_user_id);
  if (!target_user) {
    return { success: false, error: "User Not Exist" };
  }
  const existing_membership = await projectMembersDatabase.getMembership(
    project_id,
    target_user_id,
  );
  if (existing_membership) {
    return { success: false, error: "User Already Member Of That Project" };
  }
  let added_member;
  try {
    added_member = await projectMembersDatabase.addMemberWithAudit(
      project_id,
      target_user_id,
      new_role,
      requesting_user_id,
    );
  } catch (error) {
    if (isUniqueViolation(error, "project_members_pkey")) {
      return { success: false, error: "User Already Member Of That Project" };
    }
    throw error;
  }
  if (added_member.error) {
    return { success: false, error: added_member.error };
  }
  return { success: true, value: added_member.value };
}

async function getAllMembersOfProject(user_id, project_id) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[projectMemberService] getAllMembersOfProject",
  );
  const project = await projectsDatabase.getOneProject(project_id);
  if (!project) {
    return { success: false, error: "Project Not Exist" };
  }
  const membership = await projectMembersDatabase.getMembership(
    project_id,
    user_id,
  );
  if (!membership) {
    return { success: false, error: "Forbidden Not Member Of That Project" };
  }
  const project_members =
    await projectMembersDatabase.getAllMembersOfProject(project_id);
  return {
    success: true,
    value: project_members.map((member) => ({
      ...member,
      permissions: {
        is_owner: member.role === "owner",
        can_manage_members: member.role === "owner",
      },
    })),
  };
}

async function removeMemberFromProject(
  project_id,
  requesting_user_id,
  target_user_id,
) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[projectMemberService] removeMemberFromProject",
  );
  const project = await projectsDatabase.getOneProject(project_id);
  if (!project) {
    return { success: false, error: "Project Not Exist" };
  }

  const requester_membership = await projectMembersDatabase.getMembership(
    project_id,
    requesting_user_id,
  );
  if (!requester_membership || requester_membership.role !== "owner") {
    return {
      success: false,
      error: "Forbidden Only Owner Can Remove Member From Project",
    };
  }
  const target_membership = await projectMembersDatabase.getMembership(
    project_id,
    target_user_id,
  );
  if (!target_membership) {
    return { success: false, error: "Forbidden Not Member Of That Project" };
  }
  const removal = await projectMembersDatabase.removeMemberWithOwnerProtection(
    project_id,
    target_user_id,
    requesting_user_id,
    "project.member.remove",
    { user_id: target_user_id },
  );
  if (removal.error) return { success: false, error: removal.error };
  return { success: true, value: removal.value };
}

async function leaveProject(project_id, user_id) {
  const project = await projectsDatabase.getOneProject(project_id);
  if (!project) {
    return { success: false, error: "Project Not Exist" };
  }
  const membership = await projectMembersDatabase.getMembership(
    project_id,
    user_id,
  );
  if (!membership) {
    return { success: false, error: "Forbidden Not Member Of That Project" };
  }
  const removal = await projectMembersDatabase.removeMemberWithOwnerProtection(
    project_id,
    user_id,
    user_id,
    "project.member.leave",
  );
  if (removal.error) return { success: false, error: removal.error };
  return { success: true, value: removal.value };
}

async function changeMemberRole(
  project_id,
  requesting_user_id,
  target_user_id,
  new_role,
) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[projectMemberService] changeMemberRole",
  );
  const project = await projectsDatabase.getOneProject(project_id);
  if (!project) {
    return { success: false, error: "Project Not Exist" };
  }

  const requester_membership = await projectMembersDatabase.getMembership(
    project_id,
    requesting_user_id,
  );
  if (!requester_membership || requester_membership.role !== "owner") {
    return {
      success: false,
      error: "Forbidden Only Owner Can Change Role Of Member From Project",
    };
  }

  const target_membership = await projectMembersDatabase.getMembership(
    project_id,
    target_user_id,
  );
  if (!target_membership) {
    return { success: false, error: "Forbidden Not Member Of That Project" };
  }
  const change = await projectMembersDatabase.changeMemberRoleWithOwnerProtection(
    project_id,
    target_user_id,
    new_role,
    requesting_user_id,
  );
  if (change.error) return { success: false, error: change.error };
  return { success: true, value: change.value };
}

module.exports = {
  addMemberToProject,
  changeMemberRole,
  getAllMembersOfProject,
  removeMemberFromProject,
  leaveProject,
  getMembership,
};
