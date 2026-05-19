const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());
/* =========================
   REGISTER API
========================= */

app.post("/register", (req, res) => {

    const { username, email, password } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({
            message: "Semua field wajib diisi"
        });
    }

    const sql =
        "INSERT INTO users (username, email, password) VALUES (?, ?, ?)";

    db.query(
        sql,
        [username, email, password],
        (err, result) => {

            if (err) {

                console.log(err);

                return res.status(500).json({
                    message: "Register gagal"
                });

            }

            res.json({
                message: "Register berhasil"
            });

        }
    );

});
/* =========================
   LOGIN API
========================= */

app.post("/login", (req, res) => {

    const { email, password } = req.body;

    if (!email || !password) {

        return res.status(400).json({
            message: "Email dan password wajib"
        });

    }

    const sql =
        "SELECT * FROM users WHERE email = ? AND password = ?";

    db.query(
        sql,
        [email, password],
        (err, results) => {

            if (err) {

                console.log(err);

                return res.status(500).json({
                    message: "Server error"
                });

            }

            if (results.length === 0) {

                return res.status(401).json({
                    message: "Email atau password salah"
                });

            }

            res.json({
                message: "Login berhasil",
                user: results[0]
            });

        }
    );

});

/* =========================
   ADD TRANSACTION
========================= */

app.post("/transaction", (req, res) => {

    const {
        user_id,
        type,
        category,
        amount,
        note
    } = req.body;

    const sql = `
        INSERT INTO transactions
        (user_id, type, category, amount, note)
        VALUES (?, ?, ?, ?, ?)
    `;

    db.query(
        sql,
        [user_id, type, category, amount, note],
        (err, result) => {

            if (err) {

                console.log(err);

                return res.status(500).json({
                    message: "Gagal tambah transaksi"
                });

            }

            res.json({
                message: "Transaksi berhasil ditambahkan"
            });

        }
    );

});

app.post("/register", async (req, res) => {
    const { username, email, password } = req.body;

    try {
        const sql = `
            INSERT INTO users (username, email, password)
            VALUES (?, ?, ?)
        `;

        db.query(sql, [username, email, password], (err, result) => {

            if (err) {
                console.log(err);
                return res.status(500).json({
                    message: "Register gagal"
                });
            }

            res.json({
                message: "Register berhasil 🚀"
            });

        });

    } catch (error) {

        res.status(500).json({
            message: "Server error"
        });

    }
});

app.get("/", (req, res) => {
  res.json({
    message: "RafTrack AI Backend Running 🚀"
  });
});

const PORT = process.env.PORT || 5000;

/* =========================
   GET TRANSACTIONS
========================= */

app.get("/transactions/:userId", (req, res) => {

    const userId = req.params.userId;

    const sql =
        "SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC";

    db.query(
        sql,
        [userId],
        (err, results) => {

            if (err) {

                console.log(err);

                return res.status(500).json({
                    message: "Gagal mengambil data"
                });

            }

            res.json(results);

        }
    );

});
app.listen(PORT, () => {
  console.log(`Server berjalan di port ${PORT}`);
});

/* =========================
   DELETE TRANSACTION
========================= */

app.delete("/transactions/:id", (req, res) => {

    const id = req.params.id;

    const sql =
        "DELETE FROM transactions WHERE id = ?";

    db.query(sql, [id], (err, result) => {

        if (err) {

            console.log(err);

            return res.status(500).json({
                message: "Gagal hapus transaksi"
            });

        }

        res.json({
            message: "Transaksi berhasil dihapus"
        });

    });

});

/* =========================
   UPDATE TRANSACTION
========================= */

app.put("/transactions/:id", (req, res) => {

    const id = req.params.id;

    const {
        type,
        category,
        amount,
        note
    } = req.body;

    const sql =
        `UPDATE transactions
        SET type = ?,
            category = ?,
            amount = ?,
            note = ?
        WHERE id = ?`;

    db.query(
        sql,
        [type, category, amount, note, id],
        (err, result) => {

            if (err) {

                console.log(err);

                return res.status(500).json({
                    message: "Gagal update transaksi"
                });

            }

            res.json({
                message: "Transaksi berhasil diupdate"
            });

        }
    );

});