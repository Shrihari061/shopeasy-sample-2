# ShopEasy demo

A tiny e-commerce API (sign up, browse products, add to cart, check out, pay) used to test
Helix instrumentation on a local project. Data is in memory and resets on every start.

    npm install
    npm start        # http://localhost:3100

Routes: `POST /signup`, `POST /login`, `GET /products`, `GET /products/:id`, `GET /cart`,
`POST /cart/items`, `DELETE /cart/items/:productId`, `POST /checkout`, `POST /payments`, `GET /orders`.
