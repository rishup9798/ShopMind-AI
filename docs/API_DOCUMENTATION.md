# API documentation

Base URL `/api/v1`. Interactive docs at `/docs` (disabled when `ENVIRONMENT=production`).
Auth is `Authorization: Bearer <access token>`. Errors are `{"detail": "..."}`.
Lists return `{items, total, skip, limit}` where marked paginated (orders, reviews, products, customers).

Access: **public**, **signed in** (any user; data limited to the caller's own), **admin**.

| Method | Path | Access |
|---|---|---|
| GET | `/` | public |
| GET | `/api/v1/agents` | public |
| GET | `/api/v1/agents/executions` | admin |
| GET | `/api/v1/agents/executions/{id}` | admin |
| GET | `/api/v1/analytics/overview` | admin |
| GET | `/api/v1/approvals` | admin |
| GET | `/api/v1/approvals/{id}` | admin |
| PUT | `/api/v1/approvals/{id}` | admin |
| POST | `/api/v1/approvals/{id}/approve` | admin |
| POST | `/api/v1/approvals/{id}/reject` | admin |
| POST | `/api/v1/approvals/{id}/request-changes` | admin |
| GET | `/api/v1/audit-logs` | admin |
| POST | `/api/v1/auth/login` | public |
| POST | `/api/v1/auth/logout` | signed in |
| GET | `/api/v1/auth/me` | signed in |
| PUT | `/api/v1/auth/me` | signed in |
| POST | `/api/v1/auth/refresh` | public |
| POST | `/api/v1/auth/register` | public |
| GET | `/api/v1/cart` | signed in |
| DELETE | `/api/v1/cart` | signed in |
| POST | `/api/v1/cart/items` | signed in |
| PUT | `/api/v1/cart/items/{product_id}` | signed in |
| DELETE | `/api/v1/cart/items/{product_id}` | signed in |
| GET | `/api/v1/categories` | public |
| POST | `/api/v1/categories` | admin |
| GET | `/api/v1/categories/{category_id}` | public |
| PUT | `/api/v1/categories/{category_id}` | admin |
| GET | `/api/v1/competitors` | admin |
| POST | `/api/v1/competitors` | admin |
| GET | `/api/v1/competitors/products` | admin |
| POST | `/api/v1/competitors/products` | admin |
| DELETE | `/api/v1/competitors/products/{id}` | admin |
| GET | `/api/v1/customers` | admin |
| GET | `/api/v1/customers/{customer_id}` | admin |
| POST | `/api/v1/intelligence/competitors/{id}` | admin |
| POST | `/api/v1/intelligence/marketing` | admin |
| POST | `/api/v1/intelligence/operations` | admin |
| POST | `/api/v1/intelligence/pricing/{id}` | admin |
| POST | `/api/v1/intelligence/product/{id}` | admin |
| GET | `/api/v1/intelligence/results` | admin |
| POST | `/api/v1/intelligence/reviews/{id}` | admin |
| GET | `/api/v1/inventory` | admin |
| PUT | `/api/v1/inventory/{product_id}` | admin |
| POST | `/api/v1/inventory/{product_id}/receive` | admin |
| GET | `/api/v1/marketing` | admin |
| POST | `/api/v1/marketing` | admin |
| GET | `/api/v1/marketing/{id}` | admin |
| PUT | `/api/v1/marketing/{id}` | admin |
| POST | `/api/v1/marketing/{id}/submit` | admin |
| GET | `/api/v1/meta` | public |
| GET | `/api/v1/notifications` | signed in |
| PUT | `/api/v1/notifications/read-all` | signed in |
| PUT | `/api/v1/notifications/{id}/read` | signed in |
| POST | `/api/v1/orders` | signed in |
| GET | `/api/v1/orders` | signed in |
| GET | `/api/v1/orders/{order_id}` | signed in |
| PUT | `/api/v1/orders/{order_id}/cancel` | signed in |
| POST | `/api/v1/orders/{order_id}/pay` | signed in |
| PUT | `/api/v1/orders/{order_id}/status` | admin |
| GET | `/api/v1/pricing` | admin |
| GET | `/api/v1/pricing/{id}` | admin |
| GET | `/api/v1/products` | public |
| POST | `/api/v1/products` | admin |
| GET | `/api/v1/products/categories/{category_id}` | public |
| GET | `/api/v1/products/featured` | public |
| GET | `/api/v1/products/{product_id}` | public |
| PUT | `/api/v1/products/{product_id}` | admin |
| DELETE | `/api/v1/products/{product_id}` | admin |
| GET | `/api/v1/products/{product_id}/admin` | admin |
| POST | `/api/v1/reviews` | signed in |
| GET | `/api/v1/reviews` | public |
| GET | `/api/v1/reviews/{review_id}` | public |
| GET | `/api/v1/wishlist` | signed in |
| POST | `/api/v1/wishlist/items` | signed in |
| DELETE | `/api/v1/wishlist/items/{product_id}` | signed in |
| GET | `/health` | public |

## Notes

- `POST /orders` accepts an `Idempotency-Key` header. Body: `shipping_address`, `payment_method` (`mock_card` | `cod`),
  `simulate_outcome` (`success` | `failure`, card only), optional `notes`. The server cart is the source of line items.
- `POST /orders/{id}/pay` retries a failed simulated payment. `PUT /orders/{id}/status` moves
  pending -> processing -> shipped -> delivered (admin).
- Agent endpoints return `{execution_id, status, mode, model, data, message, approval_request_id?}`.
  `GET /intelligence/results?result_type=...&product_id=...` returns stored results with their `mode`.
- `GET /meta` is public and reports AI mode, payment mode ("simulated") and store rules. It never exposes secrets.
- Products: `GET /products/{id}` hides cost price; `GET /products/{id}/admin` includes it.
