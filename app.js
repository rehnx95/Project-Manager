require("dotenv").config();
const express = require("express");
const { apiResponse } = require("./utils/apiResponse");

const app = express();
app.set("trust proxy", 1);
app.use(apiResponse);
app.use(express.json());
app.get("/", (req, res) => {
  const clientUrl =
    process.env.CLIENT_URL ||
    (process.env.NODE_ENV === "production" ? null : "http://127.0.0.1:5173");
  if (clientUrl && req.headers.accept?.includes("text/html")) {
    return res.redirect(302, clientUrl);
  }
  return res.status(200).json({
    success: true,
    data: {
      service: "Project Manager API",
      client_url: clientUrl,
    },
  });
});
app.use("/", require("./route"));

app.use((req, res) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

app.use((err, req, res, next) => {
  console.error(new Date().toLocaleTimeString("en-GB"), "[error]", err.message);
  if (res.headersSent) return next(err);
  const status =
    Number.isInteger(err.status) && err.status >= 400 && err.status < 600
      ? err.status
      : Number.isInteger(err.statusCode) &&
          err.statusCode >= 400 &&
          err.statusCode < 600
        ? err.statusCode
        : 500;
  return res.status(status).json({
    success: false,
    error: status < 500 ? "Invalid request" : "Something went wrong",
  });
});

module.exports = app;

if (require.main === module) {
  const port = Number(process.env.PORT) || 9000;
  app.listen(port, "0.0.0.0", () => {
    console.log(new Date().toLocaleTimeString("en-GB"), `server is running ${port}`);
  });
}
