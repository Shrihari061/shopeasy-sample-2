// In-memory data for the demo store. Nothing here talks to a database.
export const products = [
  { id: 'p1', name: 'Ceramic mug', price: 12.5, stock: 40 },
  { id: 'p2', name: 'Linen tote bag', price: 18, stock: 25 },
  { id: 'p3', name: 'Desk lamp', price: 39.9, stock: 10 },
  { id: 'p4', name: 'Notebook set', price: 9.75, stock: 80 },
  { id: 'p5', name: 'Wireless charger', price: 24, stock: 15 },
];

export const users = new Map();     // email -> { id, email, passwordHash, createdAt }
export const sessions = new Map();  // token -> userId
export const carts = new Map();     // userId -> [{ productId, quantity }]
export const orders = [];           // { id, userId, items, total, status, createdAt }

let nextId = 1;
export const newId = (prefix) => `${prefix}_${nextId++}`;
