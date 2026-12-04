const pool = require("../db");
const crypto = require("crypto");
// Strips the password hash before logging a user row, so bcrypt hashes
// never end up in server logs even though they're not plaintext.
function safeForLog(row) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[usersDatabase] safeForLog",
  );
  if (!row) return row;
  const { password, ...rest } = row;
  return rest;
}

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

async function updateEmail(id, new_email) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[usersDatabase] updateEmail",
  );
  const result = await pool.query(
    "UPDATE users SET email=$2, updated_at=now() WHERE id=$1 RETURNING id,email,role",
    [id, new_email],
  );
  return result.rows[0];
}

async function deleteUser(user_id) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[usersDatabase] deleteUser",
  );
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM projects WHERE user_id=$1", [user_id]);
    await client.query("DELETE FROM tasks WHERE user_id=$1", [user_id]);
    const result = await client.query(
      "DELETE FROM users WHERE id=$1 RETURNING id,email",
      [user_id],
    );
    await client.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return result.rows[0];
}

async function getUserById(id) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[usersDatabase] getUser",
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
  findByEmail,
  getUserById,
  getUserByUsername,
  getAllUsers,
  deleteUser,
  updateEmail,
  createProfile,
  updateProfile,
  getProfileByUserId,
  safeForLog,
};
