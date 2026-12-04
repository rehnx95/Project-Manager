const test = require("node:test");
const assert = require("node:assert/strict");
const pool = require("../db");
const usersDatabase = require("../repository/usersDatabase");
const userService = require("../services/userService");

test("profile persistence stores and looks up usernames on profiles", async () => {
  const originalQuery = pool.query;
  const calls = [];
  pool.query = async (text, values) => {
    calls.push({ text, values });
    return { rows: [{ user_id: "user-1", username: "depot_user" }] };
  };

  try {
    await usersDatabase.createProfile({
      user_id: "user-1",
      new_name: "Depot User",
      new_bio: "A profile",
      new_username: "depot_user",
    });
    await usersDatabase.getUserByUsername("depot_user");
    await usersDatabase.getProfileByUserId("user-1");

    assert.equal((calls[0].text.match(/\$\d+/g) || []).length, 4);
    assert.deepEqual(calls[0].values, [
      "user-1",
      "Depot User",
      "A profile",
      "depot_user",
    ]);
    assert.match(calls[1].text, /FROM profiles p\s+JOIN users u ON u\.id = p\.user_id\s+WHERE p\.username=\$1/);
    assert.match(calls[2].text, /FROM profiles WHERE user_id=\$1/);
  } finally {
    pool.query = originalQuery;
  }
});

test("signup stores the user and profile in one transaction", async () => {
  const originalConnect = pool.connect;
  const calls = [];
  const client = {
    query: async (text, values) => {
      calls.push({ text, values });
      if (text.startsWith("INSERT INTO users")) {
        return { rows: [{ id: values[0], email: values[1], role: "user" }] };
      }
      return { rows: [] };
    },
    release: () => calls.push({ text: "RELEASE" }),
  };
  pool.connect = async () => client;

  try {
    const user = await usersDatabase.createUsersWithProfile(
      { email: "new@example.com", password: "hashed-password" },
      { name: "New User", bio: "Getting started", username: "new_user" },
    );

    assert.equal(user.email, "new@example.com");
    assert.deepEqual(calls.map(({ text }) => text), [
      "BEGIN",
      "INSERT INTO users (id,email,password) VALUES ($1,$2,$3) RETURNING id,role,email",
      "INSERT INTO profiles (user_id,name,bio,username) VALUES ($1,$2,$3,$4)",
      "COMMIT",
      "RELEASE",
    ]);
    assert.deepEqual(calls[2].values, [
      calls[1].values[0],
      "New User",
      "Getting started",
      "new_user",
    ]);
  } finally {
    pool.connect = originalConnect;
  }
});

test("signup with profile data uses atomic account creation", async () => {
  const originalFindByEmail = usersDatabase.findByEmail;
  const originalCreateUsers = usersDatabase.createUsers;
  const originalCreateUsersWithProfile = usersDatabase.createUsersWithProfile;
  let created;
  usersDatabase.findByEmail = async () => null;
  usersDatabase.createUsers = async () => {
    throw new Error("Profile signup must use atomic account creation");
  };
  usersDatabase.createUsersWithProfile = async (user, profile) => {
    created = { user, profile };
    return { id: "user-1", email: user.email };
  };

  try {
    const outcome = await userService.signup(
      "new@example.com",
      "long-password",
      { name: "New User", bio: "Getting started", username: "new_user" },
    );

    assert.equal(outcome.success, true);
    assert.equal(created.user.email, "new@example.com");
    assert.notEqual(created.user.password, "long-password");
    assert.deepEqual(created.profile, {
      name: "New User",
      bio: "Getting started",
      username: "new_user",
    });
  } finally {
    usersDatabase.findByEmail = originalFindByEmail;
    usersDatabase.createUsers = originalCreateUsers;
    usersDatabase.createUsersWithProfile = originalCreateUsersWithProfile;
  }
});

test("signup rolls back the user insert when profile creation fails", async () => {
  const originalConnect = pool.connect;
  const calls = [];
  const client = {
    query: async (text) => {
      calls.push(text);
      if (text.startsWith("INSERT INTO profiles")) {
        const error = new Error("Username already exists");
        error.code = "23505";
        error.constraint = "profiles_username_key";
        throw error;
      }
      if (text.startsWith("INSERT INTO users")) {
        return { rows: [{ id: "user-1", email: "new@example.com", role: "user" }] };
      }
      return { rows: [] };
    },
    release: () => calls.push("RELEASE"),
  };
  pool.connect = async () => client;

  try {
    await assert.rejects(
      usersDatabase.createUsersWithProfile(
        { email: "new@example.com", password: "hashed-password" },
        { name: "New User", bio: "Getting started", username: "taken_name" },
      ),
      /Username already exists/,
    );
    assert.deepEqual(calls, [
      "BEGIN",
      "INSERT INTO users (id,email,password) VALUES ($1,$2,$3) RETURNING id,role,email",
      "INSERT INTO profiles (user_id,name,bio,username) VALUES ($1,$2,$3,$4)",
      "ROLLBACK",
      "RELEASE",
    ]);
  } finally {
    pool.connect = originalConnect;
  }
});

test("profile updates allow the same username but reject another user's username", async () => {
  const originalLookup = usersDatabase.getUserByUsername;
  const originalUpdate = usersDatabase.updateProfile;
  let updateCalls = 0;

  try {
    usersDatabase.getUserByUsername = async () => ({ id: "user-1" });
    usersDatabase.updateProfile = async () => {
      updateCalls += 1;
      return { user_id: "user-1", username: "depot_user" };
    };

    const unchangedUsername = await userService.updateProfile(
      "user-1",
      "Depot User",
      "A profile",
      "depot_user",
    );
    assert.equal(unchangedUsername.success, true);

    usersDatabase.getUserByUsername = async () => ({ id: "user-2" });
    const duplicateUsername = await userService.updateProfile(
      "user-1",
      "Depot User",
      "A profile",
      "taken_name",
    );
    assert.deepEqual(duplicateUsername, {
      success: false,
      error: "Username is not available",
    });
    assert.equal(updateCalls, 1);
  } finally {
    usersDatabase.getUserByUsername = originalLookup;
    usersDatabase.updateProfile = originalUpdate;
  }
});
