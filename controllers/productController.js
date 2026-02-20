import { db } from "../config/db.js";

const BASE_URL = "http://localhost:5000/uploads/";

export const addProduct = (req, res) => {
  const { title, price, location, description } = req.body;
  const userId = req.user.id;

  const video = req.files.video?.[0]?.filename;

  db.query(
    "INSERT INTO products SET ?",
    {
      user_id: userId,
      title,
      price,
      location,
      description,
      video,
    },
    (err, result) => {
      const productId = result.insertId;

      const images = req.files.images;

      images.forEach((img) => {
        db.query("INSERT INTO product_images SET ?", {
          product_id: productId,
          image: img.filename,
        });
      });

      res.json({ message: "Product added" });
    }
  );
};

export const getAllProducts = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        p.id,
        p.title,
        p.price,
        p.location,
        pi.image
      FROM products p
      LEFT JOIN product_images pi 
        ON p.id = pi.product_id
      GROUP BY p.id
      ORDER BY p.id DESC
    `);

    const products = rows.map((item) => ({
      ...item,
      image: item.image ? BASE_URL + item.image : null,
    }));

    res.json(products);
  } catch (err) {
    res.status(500).json(err);
  }
};

export const getSingleProduct = async (req, res) => {
  const productId = req.params.id;

  try {
    const [[product]] = await db.query(
      `SELECT p.*, u.name, u.phone
       FROM products p
       JOIN users u ON p.user_id = u.id
       WHERE p.id = ?`,
      [productId]
    );

    const [images] = await db.query(
      `SELECT image FROM product_images WHERE product_id = ?`,
      [productId]
    );

    res.json({
      id: product.id,
      title: product.title,
      price: product.price,
      location: product.location,
      description: product.description,
      video: product.video ? BASE_URL + product.video : null,
      images: images.map((img) => BASE_URL + img.image),
      user_id: product.user_id,
      seller: {
        name: product.name,
        phone: product.phone,
      },
    });

  } catch (err) {
    res.status(500).json(err);
  }
};


export const getMyProducts = async (req, res) => {
  try {
    const userId = req.user.id;

    console.log("REQ.USER:", req.user);

    const [rows] = await db.query(
      `
      SELECT 
        p.id,
        p.title,
        p.price,
        (
          SELECT image 
          FROM product_images 
          WHERE product_id = p.id 
          LIMIT 1
        ) AS image
      FROM products p
      WHERE p.user_id = ?
      ORDER BY p.id DESC
      `,
      [userId]
    );

    const products = rows.map((item) => ({
      ...item,
      image: item.image
        ? `http://localhost:5000/uploads/${item.image}`
        : null,
    }));

    res.json(products);

  } catch (err) {
    console.log("GET MY PRODUCTS ERROR:", err);
    res.status(500).json(err.message);
  }
};

export const deleteProduct = async (req, res) => {
  const productId = req.params.id;
  const userId = req.user.id;

  try {
    await db.query(
      `DELETE FROM products WHERE id = ? AND user_id = ?`,
      [productId, userId]
    );

    res.json({ message: "Product deleted" });

  } catch (err) {
    res.status(500).json(err);
  }
};

export const updateProduct = async (req, res) => {
  const productId = req.params.id;
  const userId = req.user.id;

  const { title, price, location, description } = req.body;
  const video = req.files?.video?.[0]?.filename;

  try {
    const [[product]] = await db.query(
      `SELECT * FROM products WHERE id=? AND user_id=?`,
      [productId, userId]
    );

    if (!product) return res.status(403).json("Unauthorized");

    let query = `
      UPDATE products 
      SET title=?, price=?, location=?, description=?
    `;

    const values = [title, price, location, description];

    if (video) {
      query += `, video=?`;
      values.push(video);
    }

    query += ` WHERE id=?`;
    values.push(productId);

    await db.query(query, values);

    if (req.files?.images?.length) {
      await db.query(
        `DELETE FROM product_images WHERE product_id=?`,
        [productId]
      );

      const imageValues = req.files.images.map((file) => [
        productId,
        file.filename,
      ]);

      await db.query(
        `INSERT INTO product_images (product_id, image) VALUES ?`,
        [imageValues]
      );
    }

    res.json({ message: "Product updated successfully" });

  } catch (err) {
    res.status(500).json(err);
  }
};


export const createProduct = async (req, res) => {
  const userId = req.user.id;
  const { title, price, location, description } = req.body;

  const video = req.files?.video?.[0]?.filename || null;

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO products 
       (user_id, title, price, location, description, video)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, title, price, location, description, video]
    );

    const productId = result.insertId;

    if (req.files?.images?.length) {
      const imageValues = req.files.images.map((file) => [
        productId,
        file.filename,
      ]);

      await conn.query(
        `INSERT INTO product_images (product_id, image) VALUES ?`,
        [imageValues]
      );
    }

    await conn.commit();

    res.json({ message: "Product created successfully" });

  } catch (err) {
    await conn.rollback();
    res.status(500).json(err);
  } finally {
    conn.release();
  }
};