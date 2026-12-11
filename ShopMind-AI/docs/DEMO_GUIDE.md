# Demo guide (about 10 minutes)

Start the app (README), sign in as admin (`admin@shopmind.ai` / `admin123`). The header badge says **AI: Demo mode**
unless you configured a model; say so out loud: figures are real calculations, wording is a template.

1. **Shop** - in a private window register a customer, search the catalog, add to cart, save an item to the wishlist.
2. **Checkout** - choose "payment is declined": the order is `payment_failed`, the cart is kept. Open the order and
   *Retry simulated payment*: it becomes paid, stock is reserved. The checkout page states that nothing is charged.
3. **Fulfil** - as admin open *Orders*, advance the order to shipped. The customer sees the new status.
4. **Content** - *Products -> Add Product* (set a cost price and opening stock), then *Draft content with agent*,
   edit the suggested text if you like, **Approve**: the product description is updated.
5. **Pricing** - *Pricing*, pick the product, run the analysis. Edit the recommended price, approve it, and see the
   change in *Price change history*. A price below cost is refused.
6. **Competitors** - *Competitors*: add a competitor and a price with a data source, run the comparison; each row cites its source.
7. **Sentiment** - as the customer post a review; as admin run sentiment analysis on that product.
8. **Marketing** - *Marketing -> New campaign -> Generate content*, edit the email subject, submit, approve in the card.
   Note the page says nothing is sent.
9. **Operations** - *Inventory -> Manage* a product down below its reorder point, run the operations agent, approve the
   reorder: *Incoming* increases; *Receive* moves it into stock.
10. **Audit** - *Agent Runs* lists every execution with its mode; price changes appear under Pricing, and all approvals and edits are in the audit log API (`GET /audit-logs`).

To demonstrate real AI, set `DEMO_MODE=false` and an API key, restart, and repeat step 4: the badge shows the model name.
