const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "raftrack_ai"
});

db.connect((err) => {
  if (err) {
    console.log("Database gagal terkoneksi ❌");
    console.log(err);
  } else {
    console.log("MySQL Connected 🚀");
  }
});

module.exports = db;