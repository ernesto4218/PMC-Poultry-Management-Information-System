# Feeds Planner: System Plan

Part of PMC PMIS (Puting Manok Corporation)

---

## 1. Goal

Help the feeds planner order feeds for the warehouse faster and with less manual work, so that every truck leaves the supplier as full as possible (560 sacks per truck) and the farms never run out of feed.

The system should do the calculating and suggesting. The planner should only review, adjust, and approve.

---

## 2. The problem today

The planner currently works in Excel and does most of this by hand:

- She sees how many sacks the farms need, but has to work out by hand what that means for the warehouse after subtracting stock on hand.
- A truck carries 560 sacks. She has to arrange the order so the truck is as close to full as possible.
- The supplier's stock is a black box. She doesn't know what the supplier has until she places the order, and sometimes the supplier doesn't have enough. For example, the supplier has only 109 Booster sacks but 150 are needed.
- When the supplier is short, she has to rework the whole order to find other feeds to fill the truck.
- There is no record of how often suppliers fall short, so the same surprises repeat.

---

## 3. Who uses it

| Role | What they do in the system |
|---|---|
| **Feeds planner** (main user) | Builds, adjusts, and approves feed orders. Records the supplier's stock and confirmations. |
| **Warehouse staff** | Updates or confirms warehouse stock and records deliveries received. |
| **Manager / approver** | Views orders and shortages, and optionally approves large orders. |

Whether a manager must approve orders is still an open question (see section 11).

---

## 4. What the system knows (data sources)

The system already has most of what it needs:

| Information | Where it comes from |
|---|---|
| How many sacks each farm needs, by feed type and date | Approved placement budgets |
| How many sacks are left in the warehouse | Warehouse module |
| Truck capacity (560 sacks) | System setting |
| Orders already placed but not yet delivered | Orders made through this system |

The one missing piece is the **supplier's available stock**, which is why it needs its own input (see section 6, Screen 2).

---

## 5. Key concepts

- **Farm need:** the total sacks of a feed type that approved budgets require within a planning window.
- **Net need:** farm need minus warehouse stock minus sacks already on order. This is what really has to be ordered.
- **Urgent need:** a need that falls within a few days. Urgent needs are ordered first.
- **Flexible need:** a need that falls further in the future. These are used to fill the truck.
- **Top-up:** extra sacks added to reach the full truck, beyond the net need, as long as the warehouse has room.
- **Shortage:** the supplier can't provide the full net need of a feed.
- **Supplier stock snapshot:** a record of what the supplier said they have, with the date and time it was entered.
- **Truck fill:** how many sacks the order has compared with truck capacity (for example 522 / 560).

---

## 6. Screens

### Screen 1: Feed Planner (the main screen)

This is where the planner spends nearly all of her time.

**What she sets up**
- Supplier
- Delivery date
- The truck for this order. Each order is for one truck, and each truck has its own capacity (for example 550, 560 or 420 bags). If demand is more than one truck can carry, the planner makes another order for the next truck.

**What she sees**
1. **Truck fill bar** at the top: sacks ordered compared with capacity, for example "522 / 560, short by 38". The color shows whether the truck is full, short, or over.
2. **Proposed order table**, with one row per feed type:
   - Farm need
   - Warehouse stock (and sacks already on the way)
   - Net need
   - Supplier stock available
   - Order quantity (editable)
   - Status tags: Urgent, Short, Top-up, Covered
3. **Row details:** clicking a feed shows which farms and budgets make up that need, and by what date each is needed.
4. **Things to check:** a short list of warnings written in plain language (see section 8).
5. **Actions:**
   - Fill the truck (tops up to full using the most urgent needs first)
   - Reset to suggestion
   - Save draft
   - Approve order

**What she does**
- Checks the supplier stock numbers.
- Reviews the suggested quantities and changes any that she disagrees with.
- Approves the order.

### Screen 2: Supplier Stock Update

A quick way to record what the supplier has. It can be a panel on Screen 1 or a separate page.

- Choose a supplier.
- Enter available sacks per feed type, or paste a list copied from the supplier's Excel or message.
- The system saves it with the date and time.
- Shows when each supplier's stock was last updated, and warns if it is old.

### Screen 3: Feed Needs Overview

A read-only view of demand so the planner can see the whole picture before ordering.

- Total need per feed type over the next days or weeks.
- Warehouse stock compared with need, so low feeds stand out.
- Drill down by farm and placement.
- Flags feeds that will run out before the next possible delivery.

### Screen 4: Orders List

All feed orders in one place.

- Filters: status, supplier, date.
- Statuses: Draft, Approved, Sent to supplier, Confirmed, Delivered, Closed.
- Quick view of sacks ordered, confirmed, and delivered.

### Screen 5: Order Detail and Confirmation

Opens from the orders list.

- Shows the order as approved.
- The planner enters what the supplier **confirmed** they can deliver.
- Warehouse staff enter what was **actually delivered**.
- Any difference is shown clearly as a shortfall. Shortfalls feed back into the next suggested order automatically.
- Export or print for sending to the supplier.

### Screen 6: Settings

- Truck capacity (default 560)
- Feed types
- Suppliers
- Per feed: the maximum level the warehouse should hold and a safety level that should not go below
- How many days ahead counts as "urgent"

### Screen 7: Supplier History (later phase)

- How often each supplier has been short, and on which feeds.
- Average difference between ordered and delivered.
- Used to warn the planner ("Supplier A was short on Booster in 3 of the last 5 orders").

---

## 7. The planner's workflow

1. Open **Feed Planner**. The system has already calculated needs.
2. Choose the supplier and delivery date.
3. Update the supplier's stock. This takes about a minute.
4. The system proposes an order and shows how full the truck is.
5. She reviews the warnings and adjusts quantities if needed.
6. If the truck isn't full, she uses **Fill the truck** or adds quantities by hand.
7. She approves the order and sends it to the supplier.
8. When the supplier replies, she records the **confirmed** quantities.
9. When the truck arrives, the warehouse records what was **delivered**.

---

## 8. Business rules (how the suggestion is made)

1. **Net need first.** Only order what is really needed after warehouse stock and sacks already on the way.
2. **Urgent before flexible.** Feeds needed soonest are filled first.
3. **Never order more than the supplier has.** If the supplier is short, the order is capped at their stock and the difference is shown as a shortage.
4. **Fill the truck.** Once real needs are covered, add top-up sacks to reach the truck capacity. Top-ups prefer the most urgent feeds and are limited by what the supplier has and by the warehouse's maximum level for that feed.
5. **Don't force it.** If the truck can't be filled, say so and show how many sacks are missing. Don't invent quantities.
6. **Shortfalls carry over.** Anything the supplier didn't deliver goes back into the next suggestion.
7. **Stale data warning.** If the supplier's stock was entered more than a day ago, warn the planner to confirm it.
8. **The planner always has the final say.** Every suggested quantity can be edited. The system warns about problems but doesn't block normal edits, except for obvious errors (an empty order, or an order over truck capacity).

### Warnings the planner can see

- The supplier's stock data is old.
- A feed is short, how many sacks, and how soon it is needed.
- The order for a feed is more than the supplier has.
- The truck is short of full, or over capacity.
- This supplier has often been short on a feed (once history exists).

---

## 9. Scope

### In scope
- Calculating net feed needs from budgets, warehouse stock, and open orders.
- Recording supplier stock.
- Suggesting an order that fills trucks as much as possible.
- Editing, approving, and tracking orders through to delivery.
- Recording supplier confirmations and shortfalls.
- Warnings in plain language.

### Out of scope (for now)
- Live connection to the suppliers' own systems.
- Automatic sending of orders to suppliers.
- Payment and invoicing.
- Forecasting feed consumption from growth curves or weather.
- Optimizing across several suppliers at the same time.

---

## 10. Build phases

### Phase 1: Replace the Excel work
- Feed Needs Overview (Screen 3)
- Feed Planner with suggested order and truck fill bar (Screen 1)
- Manual supplier stock entry (Screen 2)
- Save drafts and approve orders
- Basic settings (Screen 6)

**Result:** the planner no longer calculates anything by hand.

### Phase 2: Close the loop
- Orders list and order detail (Screens 4 and 5)
- Confirmed and delivered quantities
- Shortfalls feeding into the next order
- Export of the order for the supplier

**Result:** the system learns what really happened and stops repeating the same shortage.

### Phase 3: Make it smarter
- Supplier history and reliability warnings (Screen 7)
- Splitting a shortage across a second supplier
- Notifications to the planner when a feed is about to run low
- Days of cover based on real consumption

---

## 11. Open questions to settle with the planner

1. Can one truck carry several feed types at once, or is it one feed per truck?
2. Is the 560 sack limit the same for every truck and every feed, or does it depend on sack weight?
3. How does the planner usually get the supplier's stock? By call, message, or Excel? This decides how to make Screen 2 as quick as possible.
4. How many days of lead time does the supplier need between order and delivery?
5. How many days ahead should the system look when calculating need?
6. Is there more than one warehouse, or only one delivery point?
7. Does an order need a manager's approval, or is the planner's approval enough?
8. What is the maximum amount of each feed the warehouse can hold?
9. How should it work when two suppliers are used for the same delivery?
10. Should feed be reserved for a specific farm, or is it pooled in the warehouse?

---

## 12. How we'll know it works

- Time the planner spends building an order drops from a manual Excel session to a short review.
- Trucks leave closer to 560 sacks on average.
- Fewer orders are rejected or reduced by the supplier because of low stock.
- Farms run out of a feed less often.
- The planner can explain, from the screen alone, why each quantity was suggested.