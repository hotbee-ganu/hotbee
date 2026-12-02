# HOTBEE — Brother's Master Admin & Operations Guide

_Last updated: 1 December 2026 — new Product Studio (front + back photos on one product)_

---

## 1. QUICK SUMMARY & IMPORTANT PORTALS

| Portal | Website URL | Login Details / Notes |
|---|---|---|
| **HOTBEE Storefront** | https://hotbee.netlify.app | Public customer store where customers buy T-shirts. |
| **Admin** | https://hotbee.netlify.app/admin/login | Use the admin PIN Dhiraj gave you (works on phone & laptop) |
| **Qikink Print Factory** | https://board.qikink.com | Your POD dashboard to make designs and check wallet. |
| **Razorpay Dashboard** | https://dashboard.razorpay.com | Tracks UPI/Card payments & bank settlements (T+2 days). |

---

## 2. HOW TO ADD A NEW PRODUCT (ABOUT 1 MINUTE)

Every product has **one page with all its photos**: front, back, sides. You never upload the back as a separate product again.

### Step 1: Get the photos & SKU from Qikink
1. Log in to **board.qikink.com** and open your design.
2. Download the **front** mockup and the **back** mockup (plus sides if you have them).
3. Tip: name the files like `honey-tee-front.png` and `honey-tee-back.png`. The admin then puts them in the right place by itself.
4. Copy the **Product SKU** (e.g. `MRnHs-Bk`).

### Step 2: Add product
1. Log in at **hotbee.netlify.app/admin/login**.
2. Tap the yellow **+ Add product** button (top of the menu).
3. **Photos:** drag *all* the photos into the big box at the top (or tap **Choose photos** and select them together).
   - They land in the slots: **Front · Back · Left side · Right side · Close-up · On model**.
   - Something in the wrong slot? **Drag it onto the right slot** and they swap.
   - You can also tap any single empty slot to add just that photo.
4. **Details:** product name, category (sets sizes, fabric & colours automatically), selling price, MRP, Qikink SKU.
5. Check the **Store preview** on the right (tap *Front / Back* to see both sides).
6. Tap **Publish to store**. Done, it's live.

### Photo quality: very important
- **Never use screenshots.** On Qikink use **Download mockup** to get the full-size image.
- If a photo is too small, the admin shows a red **Blurry** tag on it. Press **Replace** and upload the full-size file.
- Always fill in the **Qikink SKU**. Without it, orders for that product are **not** sent to Qikink automatically.

### Forgot the back photo? / Want to change something?
1. Go to **Products**. Any product without a back photo shows a yellow **"Add back photo"** tag.
2. Tap **Edit**, drop the back photo into the **Back** slot, tap **Save changes**.
3. The same screen changes the price, name, SKU, or hides the product (switch off **Visible on store**).

### Already uploaded front and back separately in the Design library?
1. Open **Design library**.
2. Tick the front photo first, then the back photo.
3. Tap **Create product** at the bottom. Both photos open in the Product Studio as one product.

---

## 3. WHAT HAPPENS WHEN A CUSTOMER BUYS (100% AUTOMATIC)

```text
Customer Places Order (UPI QR, GPay, Cards, or COD)
         ↓
Payment verified on server & Tax Invoice generated
         ↓
Order submitted to Qikink POD Factory automatically
         ↓
Qikink DTF prints, quality-inspects & packs in HOTBEE packaging
         ↓
Courier ships order with SMS tracking to customer
         ↓
Delivery completed → Money lands in your bank account!
```

---

## 4. TEST ORDERS (SAFE: NOTHING GETS PRINTED)

Start the customer's name with **TEST** (for example *TEST Ravi*). That order is saved and shows in Admin → Orders with a grey **Test** tag, but it is **never sent to Qikink**. Use Cash on delivery for test orders. Online payments are real money.

## 4b. HOW TO TEST A REAL ORDER

### A. Test from Customer Side:
1. Open **https://hotbee.netlify.app**.
2. Click any product and select a size (e.g., **L**).
3. Tap **Add to Cart** → **Proceed to Checkout**.
4. Enter test delivery address & mobile number.
5. Apply promo code: `WELCOME200` (₹200 off) or `HOTBEE10` (10% off above ₹999).
6. Choose **Razorpay UPI** to test live checkout.
7. Check the confirmation screen & download the Tax Invoice.

### B. Verify in Admin HQ:
1. Go to **hotbee.netlify.app/admin/orders**.
2. Your test order will appear at the top.
3. Verify customer address, phone number & total amount.
4. Change the status from the dropdown on each order. It is saved for everyone. Tap the green WhatsApp button to message the customer.
5. Click **"Sync from Qikink"** to pull the latest factory status.
6. Go to **hotbee.netlify.app/track-order** and enter the Order ID (e.g. `HB-12345`) **and the phone number** used for the order to see the timeline.

---

## 5. HOW YOU GET PAID (MONEY FLOW & PROFIT MARGINS)

| Payment Method | How Money Reaches You | Settlement Timeline |
|---|---|---|
| **Online (Razorpay UPI, GPay, Cards)** | Razorpay deposits directly into your bank account. | **T+2 working days** |
| **Cash on Delivery (COD)** | Courier collects cash at doorstep; Qikink remits to your bank. | **Every Tuesday & Friday** |

### Profit Example on 1 T-Shirt:
- Customer pays on website: **₹999**
- Qikink manufacturing cost (Garment + DTF print + Packaging): **~₹380**
- **Your Net Profit on 1 sale:** **~₹619 PROFIT**

---

## 6. BROTHER'S GOLDEN RULES FOR DAILY OPERATIONS

1. **Keep ₹1,500 – ₹2,500 in your Qikink Wallet:** Qikink deducts the raw blank tee cost (~₹380) automatically from your wallet when printing. If your wallet is empty, orders will pause. Top up at _board.qikink.com → Wallet_.
2. **Check Admin Daily:** Open **hotbee.netlify.app/admin/orders** once a day to see new orders.
3. **Hit "Sync from Qikink":** Once every morning, tap the sync button to refresh tracking numbers.
4. **Keep adding fresh designs:** Whenever you make a new design on Qikink, add it with **+ Add product**, always with the front *and* back photo.
5. **Check "Needs your attention"** on the Dashboard: it lists products missing a back photo or a Qikink SKU.
