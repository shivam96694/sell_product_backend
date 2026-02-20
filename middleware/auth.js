import jwt from "jsonwebtoken";

export const auth = (req, res, next) => {
  try {
   let token = req.headers.authorization;
console.log("TOKEN FROM HEADER:", token);
    if (!token) {
      return res.status(401).json("No token provided");
    }

    // ✅ Remove Bearer if present
    if (token.startsWith("Bearer ")) {
      token = token.split(" ")[1];
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded;

    next();
  } catch (err) {
    console.log("AUTH ERROR:", err.message);
    return res.status(401).json("Invalid token");
  }
};