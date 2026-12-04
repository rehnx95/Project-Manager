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
