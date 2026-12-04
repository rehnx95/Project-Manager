const pool = require("../db");
const crypto = require("crypto");
const securityDatabase = require("./securityDatabase");
const { withTransaction } = require("./transaction");

async function createUsers(new_user) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[usersDatabase] createUsers",
  );
  const id = crypto.randomUUID();
  const result = await pool.query(
    "INSERT INTO users (id,email,password) VALUES ($1,$2,$3) RETURNING id,role,email",
    [id, new_user.email, new_user.password],
  );
  return result.rows[0];
}

async function createUsersWithProfile(new_user, profile) {
  return withTransaction(async (client) => {
    const user_id = crypto.randomUUID();
    const result = await client.query(
      "INSERT INTO users (id,email,password) VALUES ($1,$2,$3) RETURNING id,role,email",
      [user_id, new_user.email, new_user.password],
    );
    await client.query(
      "INSERT INTO profiles (user_id,name,bio,username) VALUES ($1,$2,$3,$4)",
      [user_id, profile.name, profile.bio, profile.username],
    );
    return result.rows[0];
  });
}

async function createProfile(new_profile) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[usersDatabase] createProfile",
  );
  const result = await pool.query(
    "INSERT INTO profiles (user_id,name,bio,username) VALUES ($1,$2,$3,$4) RETURNING *",
    [
      new_profile.user_id,
      new_profile.new_name,
      new_profile.new_bio,
      new_profile.new_username,
    ],
  );
  return result.rows[0];
}

async function findByEmail(email) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[usersDatabase] findByEmail",
  );
  const result = await pool.query(
    "SELECT id,email,password,role FROM users WHERE email=$1",
    [email],
  );
  return result.rows[0];
}

async function updateEmail(id, new_email, client = pool) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[usersDatabase] updateEmail",
  );
  const result = await client.query(
    "UPDATE users SET email=$2, updated_at=now() WHERE id=$1 RETURNING id,email,role",
    [id, new_email],
  );
  return result.rows[0];
}

async function updateEmailWithAudit(
  id,
  new_email,
  actor_user_id,
  action,
  metadata,
) {
  return withTransaction(async (client) => {
    const updated_user = await updateEmail(id, new_email, client);
    if (!updated_user) return null;
    await securityDatabase.createAuditLog(
      actor_user_id,
      action,
      "user",
      id,
      metadata,
      client,
    );
    return updated_user;
  });
}

async function deleteUser(user_id) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[usersDatabase] deleteUser",
  );
  return withTransaction(async (client) => {
    const user = await client.query(
      "SELECT id FROM users WHERE id=$1 FOR UPDATE",
      [user_id],
    );
    if (user.rowCount === 0) return null;

    const dependencies = await client.query(
      `SELECT
         EXISTS (SELECT 1 FROM projects WHERE user_id=$1) AS owns_projects,
         EXISTS (SELECT 1 FROM project_members WHERE user_id=$1) AS memberships,
         EXISTS (SELECT 1 FROM tasks WHERE user_id=$1) AS created_tasks,
         EXISTS (SELECT 1 FROM task_assignees WHERE user_id=$1) AS assignments,
         EXISTS (SELECT 1 FROM comments WHERE user_id=$1) AS comments`,
      [user_id],
    );
    const blockers = dependencies.rows[0];
    const reasons = [];
    if (blockers.owns_projects) reasons.push("delete projects you created");
    if (blockers.memberships) reasons.push("leave all project memberships");
    if (blockers.created_tasks) reasons.push("ask project owners to remove tasks you created");
    if (blockers.assignments) reasons.push("ask project owners to unassign you");
    if (blockers.comments) reasons.push("delete your project comments");
    if (reasons.length) {
      return {
        error: `Account deletion blocked; first ${reasons.join(", ")}.`,
      };
    }

    await securityDatabase.createAuditLog(
      user_id,
      "user.delete",
      "user",
      user_id,
      {},
      client,
    );
    const result = await client.query(
      "DELETE FROM users WHERE id=$1 RETURNING id,email",
      [user_id],
    );
    return result.rows[0];
  });
}

async function getUserById(id) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[usersDatabase] getUserById",
  );
  const result = await pool.query(
    "SELECT id,email,role FROM users WHERE id=$1",
    [id],
  );
  return result.rows[0];
}

async function getUserByUsername(username) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[usersDatabase] getUserByUsername",
  );
  const result = await pool.query(
    `SELECT u.id, u.email, u.role, p.username
     FROM profiles p
     JOIN users u ON u.id = p.user_id
     WHERE p.username=$1`,
    [username],
  );
  return result.rows[0];
}

async function getAllUsers() {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[usersDatabase] getAllUsers",
  );
  const result = await pool.query("SELECT id,email,role FROM users");
  return result.rows;
}

async function updateProfile(
  user_id,
  updated_name,
  updated_bio,
  updated_username,
) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[usersDatabase] updateProfile",
  );
  const result = await pool.query(
    "UPDATE profiles SET name=COALESCE($2,name), bio=COALESCE($3,bio),username=COALESCE($4,username) WHERE user_id=$1 RETURNING *",
    [user_id, updated_name, updated_bio, updated_username],
  );
  return result.rows[0];
}

async function getProfileByUserId(user_id) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[usersDatabase] getProfileByUserId",
  );
  const result = await pool.query("SELECT * FROM profiles WHERE user_id=$1", [
    user_id,
  ]);
  return result.rows[0];
}

module.exports = {
  createUsers,
  createUsersWithProfile,
  findByEmail,
  getUserById,
  getUserByUsername,
  getAllUsers,
  deleteUser,
  updateEmailWithAudit,
  createProfile,
  updateProfile,
  getProfileByUserId,
};
