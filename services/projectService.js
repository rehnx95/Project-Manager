const projectsDatabase = require("../repository/projectsDatabase");
const projectMembersDatabase = require("../repository/projectMembersDatabase");
const { canEditTask, isProjectOwner } = require("../utils/permissions");

async function createProject(
  user_id,
  new_project_name,
  new_description,
  new_status,
) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[projectService] createProject");
  const new_project = {
    user_id,
    new_project_name,
    new_description,
    new_status,
  };
  const result = await projectsDatabase.createProjectWithOwner(new_project);
  return { success: true, value: result };
}

// logged in user can see all their by searching with project id
async function getOneProject(user_id, project_id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[projectService] getOneProject");
  const project = await projectsDatabase.getOneProject(project_id);

  if (!project) {
    return { success: false, error: "Project Not Exist" };
  }
  const membership = await projectMembersDatabase.getMembership(
    project_id,
    user_id,
  );
  if (!membership) {
    return { success: false, error: "Forbidden Not Assign To That Project" };
  }
  return {
    success: true,
    value: {
      ...project,
      permissions: {
        role: membership.role,
        can_edit: isProjectOwner(membership),
        can_delete: isProjectOwner(membership),
        can_manage_members: isProjectOwner(membership),
      },
    },
  };
}

// Projects this user CREATED — based on projects.user_id, the owner
// column set once at creation time. Does not include projects the
// user was later added to as a member/owner of someone else's project.
async function getProjectsCreatedByUser(user_id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[projectService] getProjectsCreatedByUser");

  const projects = await projectsDatabase.getProjectsCreatedByUser(user_id);
  return { success: true, value: projects || [] };
}

// Projects this user is INVOLVED IN — based on project_members, so it
// includes projects they created (auto-added as owner) AND projects
// they were added to later by someone else.
async function getProjectsInvolvedIn(user_id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[projectService] getProjectsInvolvedIn");
  const projects = await projectsDatabase.getProjectsForUser(user_id);
  return {
    success: true,
    value: projects.map(({ role, ...project }) => ({
      ...project,
      permissions: {
        role,
        can_edit: isProjectOwner({ role }),
        can_delete: isProjectOwner({ role }),
        can_manage_members: isProjectOwner({ role }),
      },
    })),
  };
}

async function getTaskByProject(user_id, project_id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[projectService] getTaskByProject");
  const project = await projectsDatabase.getOneProject(project_id);
  if (!project) {
    return { success: false, error: "Project Not Exist" };
  }

  const membership = await projectMembersDatabase.getMembership(
    project_id,
    user_id,
  );
  if (!membership) {
    return { success: false, error: "Forbidden Not Assign To That Project" };
  }

  const tasks = await projectsDatabase.getTasksByProjectForUser(project_id, user_id);
  const value = tasks.map(({ is_assignee, ...task }) => {
    const canEdit = canEditTask(
      user_id,
      task,
      membership,
      is_assignee,
    );
    return {
      ...task,
      permissions: {
        can_edit: canEdit,
        can_complete: canEdit,
        can_delete: isProjectOwner(membership),
      },
    };
  });
  return { success: true, value };
}

async function getProjectActivity(user_id, project_id, limit = 50) {
  const project = await projectsDatabase.getOneProject(project_id);
  if (!project) return { success: false, error: "Project Not Exist" };
  const membership = await projectMembersDatabase.getMembership(project_id, user_id);
  if (!membership) return { success: false, error: "Forbidden Not Assign To That Project" };
  return { success: true, value: await projectsDatabase.getProjectActivity(project_id, limit) };
}

async function updateProject(
  user_id,
  project_id,
  new_project_name,
  new_description,
  new_status,
) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[projectService] updateProject");
  const project = await projectsDatabase.getOneProject(project_id);
  if (!project) {
    return { success: false, error: "Project Not Exist" };
  }
  const membership = await projectMembersDatabase.getMembership(
    project_id,
    user_id,
  );
  if (!isProjectOwner(membership)) {
    return { success: false, error: "Forbidden Only Owner Can Update Project" };
  }
  const updated_project = await projectsDatabase.updateProject(
    project_id,
    new_project_name,
    new_description,
    new_status,
  );
  return { success: true, value: updated_project };
}

async function deleteProject(project_id, user_id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[projectService] deleteProject");
  const project = await projectsDatabase.getOneProject(project_id);
  if (!project) {
    return { success: false, error: "Project Not Exist" };
  }
  const membership = await projectMembersDatabase.getMembership(
    project_id,
    user_id,
  );
  if (!isProjectOwner(membership)) {
    return { success: false, error: "Forbidden Only Owner Can Delete Project" };
  }
  const result = await projectsDatabase.deleteProjectWithAudit(
    project_id,
    user_id,
  );
  if (result.error) {
    return { success: false, error: result.error };
  }
  return { success: true, value: result.value };
}

module.exports = {
  createProject,
  getOneProject,
  getProjectsCreatedByUser,
  getProjectsInvolvedIn,
  getTaskByProject,
  updateProject,
  deleteProject,
  getProjectActivity,
};