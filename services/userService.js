const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const usersDatabase = require("../repository/usersDatabase");
const securityDatabase = require("../repository/securityDatabase");
const { success } = require("zod");
const { error } = require("console");

async function signup(email, password) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[userService] signup");
  const existing = await usersDatabase.findByEmail(email);
  if (existing) {
    return { success: false, error: "Email Already Exist" };
  }
  const hashed_password = await bcrypt.hash(password, 10);
  const new_user = {
    email,
    password: hashed_password,
  };
  const created_user = await usersDatabase.createUsers(new_user);
  return { success: true, value: created_user };
}

async function login(email, password) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[userService] login");
  const user = await usersDatabase.findByEmail(email);
  const hash_to_compare = user
    ? user.password
    : "$2b$10$invalidsaltinvalidsaltinvalidsa";
  const is_match = await bcrypt.compare(password, hash_to_compare);

  if (!user || !is_match) {
    return { success: false, error: "Unauthorize" };
  }
  const jti = require("crypto").randomUUID();
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, jti },
    process.env.JWT_SECRET,
    { expiresIn: "1h" },
  );
  await securityDatabase.createTokenSession(
    jti,
    user.id,
    new Date(Date.now() + 60 * 60 * 1000),
  );
  return { success: true, value: token };
}

async function selfUpdateEmail(user_id, old_email, new_email) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[userService] selfUpdateEmail",
  );
  const email_check = await usersDatabase.findByEmail(new_email);
  if (email_check && email_check.id !== user_id) {
    return { success: false, error: "Email Already Exist" };
  }
  const updated_user = await usersDatabase.updateEmail(user_id, new_email);
  if (!updated_user) {
    return { success: false, error: "User Not Exist" };
  }
  await securityDatabase.createAuditLog(
    user_id,
    "user.email.update",
    "user",
    user_id,
    { old_email, new_email },
  );
  const new_user = {
    id: updated_user.id,
    oldEmail: old_email,
    newEmail: updated_user.email,
  };
  return { success: true, value: new_user };
}

async function updateOtherEmail(
  requested_id,
  requested_email,
  requested_role,
  target_id,
  new_email,
) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[userService] updateOtherEmail",
  );

  if (requested_role !== "admin") {
    return {
      success: false,
      error: "Forbidden Only Owner Can Update Other Email",
    };
  }

  const email_check = await usersDatabase.findByEmail(new_email);
  if (email_check && email_check.id !== target_id) {
    return { success: false, error: "Email Already Exist" };
  }

  const user = await usersDatabase.getUser(target_id);
  if (user && user.role === "admin" && target_id !== requested_id) {
    return { success: false, error: "Forbidden Cannot Modify Another Admin" };
  }
  const updated_user = await usersDatabase.updateEmail(target_id, new_email);
  if (!updated_user) {
    return { success: false, error: "User Not Exist" };
  }
  await securityDatabase.createAuditLog(
    requested_id,
    "user.email.admin_update",
    "user",
    target_id,
    { old_email: user.email, new_email },
  );

  const new_user = {
    id: target_id,
    oldEmail: user.email,
    newEmail: new_email,
    requestedAdminId: requested_id,
    requestedAdminEmail: requested_email,
  };
  return { success: true, value: new_user };
}

async function getUserById(id) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[userService] getUser");
  const user = await usersDatabase.getUserById(id);
  if (!user) {
    return { success: false, error: "User Not Exist" };
  }
  return { success: true, value: user };
}

async function getUserByUsername(username) {
  console.log(new Date().toLocaleTimeString("en-GB"), "[userService] getUser");
  const user = await usersDatabase.getUserByUsername(username);
  if (!user) {
    return { success: false, error: "User Not Exist" };
  }
  return { success: true, value: user };
}

async function getAllUsers() {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[userService] getAllUsers",
  );
  const all_users = await usersDatabase.getAllUsers();
  return { success: true, value: all_users };
}

async function deleteUser(user_id) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[userService] deleteUser",
  );
  await securityDatabase.createAuditLog(
    user_id,
    "user.delete",
    "user",
    user_id,
  );
  const deleted_user = await usersDatabase.deleteUser(user_id);
  if (!deleted_user) {
    return { success: false, error: "User Not Exist" };
  }

  return { success: true, value: deleted_user };
}

async function logout(jti) {
  await securityDatabase.revokeToken(jti);
  return { success: true };
}

async function createProfile(user_id, new_name, new_bio, new_username) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[userService] createProfile",
  );
  const existing = await usersDatabase.getUserByUsername(new_username);
  if (existing) {
    return { success: false, error: "Username is not available" };
  }
  const new_profile = {
    user_id,
    new_name,
    new_bio,
    new_username,
  };
  const created_profile = await usersDatabase.createProfile(new_profile);
  return { success: true, value: created_profile };
}

async function updateProfile(user_id, new_name, new_bio, new_username) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[userService] updateProfile",
  );
  const existing = await usersDatabase.getUserByUsername(new_username);
  if (existing && existing.id !== user_id) {
    return { success: false, error: "Username is not available" };
  }
  const updated_profile = await usersDatabase.updateProfile(
    user_id,
    new_name,
    new_bio,
    new_username,
  );
  if (!updated_profile) return { success: false, error: "Profile Not Exist" };

  return { success: true, value: updated_profile };
}

async function getProfile(user_id) {
  console.log(
    new Date().toLocaleTimeString("en-GB"),
    "[userService] getProfile",
  );

  const profile = await usersDatabase.getProfileByUserId(user_id);
  if (!profile) return { success: false, error: "Profile Not Exist" };
  return { success: true, value: profile };
}

module.exports = {
  signup,
  login,
  getAllUsers,
  deleteUser,
  logout,
  getUserById,
  getUserByUsername,
  selfUpdateEmail,
  updateOtherEmail,
  updateProfile,
  createProfile,
  getProfile,
};
