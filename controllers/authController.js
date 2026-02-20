import { db } from "../config/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export const register = async (req, res) => {
  const { name, email, phone, password } = req.body;

  try {
    const [existing] = await db.query(
      "SELECT * FROM users WHERE email=?",
      [email]
    );

    if (existing.length)
      return res.status(400).json("Email already exists");

    const hashed = await bcrypt.hash(password, 10);

    await db.query(
      "INSERT INTO users (name, email, phone, password) VALUES (?, ?, ?, ?)",
      [name, email, phone, hashed]
    );

    res.json({ message: "User registered successfully" });

  } catch (err) {
    res.status(500).json(err);
  }
};


export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const [rows] = await db.query(
      "SELECT * FROM users WHERE email=?",
      [email]
    );

    if (!rows.length)
      return res.status(404).json("User not found");

    const user = rows[0];

    if (!user.password)
      return res.status(500).json("Password column missing");

    const match = await bcrypt.compare(password, user.password);

    if (!match)
      return res.status(400).json("Wrong password");

    if (!process.env.JWT_SECRET)
      return res.status(500).json("JWT_SECRET missing");

    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });

  } catch (err) {
    console.log("LOGIN ERROR:", err);
    res.status(500).json("Server error");
  }
};