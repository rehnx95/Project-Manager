const app = require("./app");

const port = Number(process.env.PORT) || 9000;
app.listen(port, "0.0.0.0", () => {
  console.log(new Date().toLocaleTimeString("en-GB"), `server is running ${port}`);
});
