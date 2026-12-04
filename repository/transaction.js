const pool = require("../db");

async function withTransaction(work) {
  const client = await pool.connect();
  let started = false;
  try {
    await client.query("BEGIN");
    started = true;
    const result = await work(client);
    await client.query("COMMIT");
    started = false;
    return result;
  } catch (error) {
    if (started) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        throw new AggregateError(
          [error, rollbackError],
          "Transaction failed and rollback also failed",
        );
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { withTransaction };
