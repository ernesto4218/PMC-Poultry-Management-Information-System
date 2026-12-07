# Feeds Planner: Order Algorithm

This document describes how the Feeds Planner builds a suggested order. It matches what the page currently does.

---

## 1. Purpose

Given the feed that farms still need, the feed already in the warehouse, what the supplier has, and the truck chosen for the order, suggest how many sacks of each feed to order so that:

1. The most urgent feed is ordered first.
2. The order never asks for more than the supplier has.
3. The truck is as full as possible.

The planner can change any suggested quantity. The algorithm only makes the starting suggestion.

---

## 2. Inputs

| Input | Where it comes from |
|---|---|
| Schedule rows: feed, farm, batch, due date, sacks still to deliver (`remainingQty`) | Approved budget schedules, after subtracting what has already been dispatched |
| Warehouse stock per feed type | Warehouse module |
| Supplier stock per feed type | Typed by the planner. If left blank, the supplier is treated as having no limit. |
| Truck and its capacity | Chosen by the planner, one truck per order (420, 550 or 560 bags) |
| Delivery date | Chosen by the planner. It only decides which rows are tagged "Early". |
| Today's date | Server (Philippine time). It decides which rows are "Overdue". |

### Feed types

Schedule names such as BOOSTER 1, BOOSTER 2 and BOOSTER 3 are delivery numbers of the same product. They are grouped by name into three feed types:

- Booster
- Starter
- Grower
- Other (anything else)

---

## 3. Step by step

### Step 1: Net need per row

For each feed type:

1. Take its schedule rows and sort them by due date, oldest first.
2. Start with the warehouse stock of that feed.
3. Go down the rows. Use the warehouse stock to cover each row's `remainingQty`, earliest first, until the stock runs out.
4. What is left on a row after that is its **net need**.

Example: Booster warehouse stock is 100. Row A (due Dec 5) needs 56 and row B (due Dec 12) needs 56. Row A is fully covered (net need 0). Row B is covered for 44, so its net need is 12.

### Step 2: One list ordered by due date

Take every row with a net need above 0, from all feed types, and sort them by due date, oldest first. Overdue rows are at the top because their dates are earliest.

### Step 3: Fill the truck

```
space    = capacity of the chosen truck
ordered  = 0 sacks for each feed type

for each row in the list (oldest due date first):
    if space is 0: stop

    supplier_left = supplier stock of this feed - ordered[this feed]
                    (no limit if the supplier stock was left blank)

    give = the smallest of:
             the row's net need
             supplier_left
             space

    ordered[this feed] += give
    space -= give
```

Results:

- Each feed gets a total quantity to order.
- If the supplier is out of a feed, its rows get nothing and the loop moves on to the next row. This usually belongs to a different feed, so the truck still fills with feed the supplier does have.
- Rows due after the chosen delivery date that end up in the order are the ones pulled forward to fill the truck.

### Step 4: Spread each feed's order over its rows

The total per feed is handed back to that feed's rows, oldest due date first, up to each row's net need. This shows the planner which farm and batch each sack is for.

---

## 4. Row and feed labels

| Label | Meaning |
|---|---|
| **Overdue** | The row's due date is before today and it still has a net need. |
| **Early** | The row is in the order but its due date is after the chosen delivery date. |
| **Not covered** | The row has a net need that this order doesn't fully cover. |
| **Short** | For the feed, the net need due by the delivery date is more than the quantity ordered. |
| **Extra** | The planner ordered more than the feed's total net need. |
| **Covered** | The feed has no net need left. |

---

## 5. What happens when the truck is short

The truck can end up short of its capacity for two reasons.

| Reason | What it means |
|---|---|
| **Supplier doesn't have enough** | The supplier's stock limits one or more feeds, even after pulling in later rows. |
| **No more demand** | Every scheduled sack is already in the order, so there is nothing left to add. |

### Best-fit truck

When the supplier can't supply enough sacks to fill the chosen truck:

```
available = sum over feeds of: smaller of (total net need, supplier stock)

trucks = all trucks, biggest capacity first

if some truck has capacity <= available:
    suggest the biggest such truck (it can be filled completely)
else:
    suggest the smallest truck and show how many sacks it will carry
```

The suggestion is skipped if it is the truck already chosen.

### Other options shown to the planner

1. Order the missing sacks of a short feed from another supplier, or leave them for the next order.
2. Add more sacks by hand in the Order column.
3. Send the order as it is. Sacks not ordered stay on the schedule and appear in the next order.

---

## 6. Rules the planner can rely on

1. Feed is never suggested beyond what the supplier has, when the supplier's stock was entered.
2. Overdue and earliest-due feed is always ordered before later feed.
3. The suggestion never exceeds the truck's capacity.
4. The suggestion changes when the supplier stock or the truck changes. Quantities the planner typed by hand are kept until she resets to the suggestion or changes the supplier stock or the truck.
5. The planner always has the final say. Her edits are never overwritten without her action.

---

## 7. Limits of this method

- **One truck at a time.** It doesn't decide how to share feed across several trucks in the same week. Each order is built separately, and the sacks not ordered stay on the schedule for the next order.
- **Supplier stock is typed in.** If it is left blank, the supplier is treated as unlimited, and the page warns about it.
- **No lead times or storage limits.** These were left out on purpose, so how far ahead the order pulls demand is the planner's decision. The "Early" tag shows her what she is pulling forward.
- **Greedy, not optimal.** It always takes the most urgent sacks first. This is a good rule for filling a truck, but it doesn't compare every possible split between feeds.
- **Row-level supplier limits aren't tracked.** The supplier's stock is one number per feed type, not per product code.

---

## 8. Possible improvements

1. **Plan several trucks at once.** The planner enters the supplier stock once, and the system divides all the demand across the trucks in due-date order. Each truck would be full except possibly the last.
2. **Read supplier stock from the system.** Use the existing supplier stock data instead of typing it.
3. **Remember supplier shortages.** Record what the supplier confirmed and delivered, and warn when a supplier is often short on a feed.
4. **Order by more than due date.** For example, prefer finishing one farm's batch before starting another.