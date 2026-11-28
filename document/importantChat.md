Zaib, now I understand exactly what you're asking. You don't just want to know which buttons to create in the admin dashboard. You want to understand the complete restaurant menu management system: how an owner creates products, connects extras, creates offers, and how all that information automatically appears on the customer website and travels into the cart and final order.

Let's learn this properly, using the industry-standard restaurant commerce approach.

And one correction: We are planning the final client delivery, not a temporary MVP. We will keep it simple to operate, but complete and reliable.

# 1. First understand the entire system

There are six important building blocks.

Restaurant Admin Dashboard

Owner creates and manages everything

Categories

Pizza, Burgers, Drinks

Products

Chicken Pizza, Burger

Modifier Groups

Size, toppings, sauces

Add-on Products

Drinks, fries, bread

Deals & Promotions

Family deals, discounts, coupons

Customer Ordering Website

Automatically displays the configured menu and choices

Cart → Checkout → Order → Restaurant Dashboard

The important thing is that we manage the data once in Admin. We don't manually create the same product again on the customer website.

# 2. Understand the difference between products, extras and add-ons

This is the most important lesson.

Let's use a pizza restaurant as our example.

## A. Categories

Categories are simply folders for organizing the menu.

Menu Categories

Admin

# 🍕

Pizza

# 🍔

Burgers

# 🍗

BBQ

# 🥖

Bread

# 🥤

Drinks

# 🍟

Sides

# 🍰

Desserts

# 🎁

Deals

The admin can:

- Create a category.
- Upload a category image.
- Change its name.
- Set its display order.
- Activate or deactivate it.

The category automatically appears in the customer menu when published.

## B. Main Products

A product is something the customer can purchase.

For example:

| Category | Products            |
| -------- | ------------------- |
| Pizza    | Chicken Tikka Pizza |
| Pizza    | Fajita Pizza        |
| Burgers  | Beef Burger         |
| Burgers  | Zinger Burger       |
| Bread    | Garlic Bread        |
| Drinks   | Coca-Cola           |
| Drinks   | Sprite              |
| Sides    | French Fries        |

Every product has its own:

- Name.
- Description.
- Images.
- Category.
- Price or pricing variants.
- Availability.
- Preparation information, if needed.

Important: A drink should be created once as a product, even if we display it in multiple places.

## C. Variants

Variants are different versions of the same product.

Example: Chicken Tikka Pizza.

Chicken Tikka Pizza

Product variants managed in Admin

| Variant | Price     |
| ------- | --------- |
| Small   | Rs. 800   |
| Medium  | Rs. 1,000 |
| Large   | Rs. 1,200 |

Other examples:

- Burger: Single / Double.
- Drink: 500ml / 1L / 1.5L.
- Sweet: 500g / 1kg / 2kg.
- Bread: Small / Large.

A variant can change the base price.

## D. Modifier Groups — The actual extras system

Now pay attention to this part.

A modifier group is a reusable collection of choices attached to a product.

For example, create these groups in Admin:

Modifier Group 1: Choose Crust

Required · Select one

- Regular Crust — Free
- Thin Crust — Free
- Cheese Burst — +Rs. 200

Modifier Group 2: Extra Toppings

Optional · Select up to 4

- Extra Cheese — +Rs. 150
- Extra Chicken — +Rs. 200
- Olives — +Rs. 100
- Jalapeños — +Rs. 80

Modifier Group 3: Sauces

Optional · Select up to 2

- Garlic Sauce — Free
- BBQ Sauce — +Rs. 50
- Special Sauce — +Rs. 70

Now, what do we do with these groups?

We assign them to products.

| Product             | Assigned modifier groups      |
| ------------------- | ----------------------------- |
| Chicken Tikka Pizza | Crust, Extra Toppings, Sauces |
| Fajita Pizza        | Crust, Extra Toppings, Sauces |
| Beef Burger         | Cheese, Sauces                |
| Zinger Burger       | Cheese, Sauces                |

We create the groups once and reuse them.

The product-to-group connection controls which choices appear for each product.

This is how we avoid creating hundreds of duplicate extras.

## E. Add-on Products

Now understand the difference between a modifier and an add-on product.

An add-on is an actual product that the customer can add alongside the main product.

For example, when someone orders pizza:

Complete Your Meal

[Coca-Cola Original Taste Soft Drink 500Ml - Tesco Groceries](https://images.openai.com/static-rsc-4/IAmMNQ4zXtjPuP3Wa16vCGmhRk2wOZUhzF0IVhcWzKcWeNdPzQwmQ-9qfZCV3uH9PS4NaRy6YAyO_BE6NWsoJDkLuBJUdM--45hF0v1pqqyQNcoHQ0Q_T67ErNjQFdTynk21027irMWApuy3EH2sLMlqJPgvyI33oMOCH0BAaPs?purpose=inline)

Coca-Cola 500ml

Rs. 150

\+ Add

[Nick's Restaurant and Bar - Dinner](https://images.openai.com/static-rsc-4/49O7gmty40rTnNsxBSG4mw2ip1jLmprBq_4E7ZuIVrsKwP0W_3ZQGwD8mqw9pqCPjvetUScB7OSlmXDWkhwQz4uFnIwYX-xz-X0Cs9BBEQRY8WeQpoiMqBuBfpqklkg4cj8UgSQqPkmOyl6B6sDw2hjQAWgZUEdDEV_UhFSnMww?purpose=inline)

Garlic Bread

Rs. 250

\+ Add

[Commercial Portfolio — Changiz Jalayer | Advertising Photography — Changiz Jalayer | Photography](https://images.openai.com/static-rsc-4/sxuoiAYRACCtqE5a0Nr13qK_Y_-wXg2dwHlvF1ce45uQjH8bJ5hEXQIl34-IBP7ZWuMGrOvtFhmnhtRafIf8-HB7iO2rX2s880Ny-CwD35hgqsVQLkT7gcaeAC--vhHz6e0KyRXW5Hd9-HGnu4xl4s6l8V7XpFqhn60tel14Wak?purpose=inline)

French Fries

Rs. 200

\+ Add

In Admin, we create an Add-on Group called `Complete Your Meal`.

Then we attach existing products:

- Coca-Cola.
- Garlic Bread.
- French Fries.

We can attach this group to pizza products.

The same Coca-Cola product can appear:

1. In the Drinks category.
2. As an add-on to pizza.
3. Inside a family deal.

We never need three separate Coca-Cola records.

### Remember this difference

| Item                  | Type                |
| --------------------- | ------------------- |
| Extra Cheese          | Modifier            |
| Extra Chicken Topping | Modifier            |
| Crust Selection       | Variant or modifier |
| Coca-Cola Bottle      | Product             |
| Garlic Bread          | Product             |
| French Fries          | Product             |

A useful rule: if it is independently sold, managed and priced as a menu item, it should generally be a product. If it modifies another product, it is generally a modifier.

# 3. How the Admin Dashboard will actually work

Now let's walk through the real owner workflow.

Imagine the restaurant owner opens the dashboard.

The navigation will look like this:

Restaurant Admin

Categories

Products

Variants & Modifiers

Add-on Groups

Deals & Combos

Promotions & Coupons

Orders

The owner follows this sequence.

Step 1 — Create categories

Create Pizza, Burgers, Drinks, Bread, BBQ and other sections.

Step 2 — Create modifier groups

Create reusable groups such as Pizza Sizes, Crust, Extra Toppings, Cheese and Sauces.

Step 3 — Create products

Create Chicken Tikka Pizza, Fajita Pizza, Zinger Burger, Coca-Cola and so on.

Step 4 — Assign variants and modifier groups

Open Chicken Tikka Pizza and attach the relevant groups.

Step 5 — Create add-on groups

Create `Complete Your Meal`, select existing drinks and sides, and assign it to the appropriate products.

Step 6 — Create offers and combos

Select the products that should be included in each deal.

Step 7 — Publish

The customer website fetches the published menu configuration.

That's the entire management workflow.

# 4. Now understand offers and deals properly

There are two different concepts that restaurants often call offers.

We should support both.

## A. Combos and meal deals

A combo is a sellable bundle of products.

Example:

[Rayman's — Pizza, Chicken & Kebabs in Morecambe](https://images.openai.com/static-rsc-4/ZEV34J8TuvV5yFh7QPlFi7B_mweemx-I8OQGJwJwtCcFYVTXtWerYs1jI2wKIER5ON_M6GlhnYyAX65H7g71IG26gKLcNFU0bfuzA-Ih8BGEeBjWhIEHigYGdxeTU64Ekzx9g1BWnAznHY4SfCHMaKZYo6XUNKStGQaTuso3NYU?purpose=inline)

[raymans.co.uk](https://raymans.co.uk/?utm_source=chatgpt.com)

Family Deal — Rs. 3,000

- Two Large Pizzas.
- One Garlic Bread.
- One 1.5L Drink.

In Admin:

1. Click Create Deal.
2. Enter its name and description.
3. Set its promotional image.
4. Set the bundle price.
5. Add the required product slots.
6. Select which products/flavors customers can choose.
7. Configure available upgrades and additional charges.
8. Set its availability and publish.

For example, customers might choose any two eligible pizza flavors.

The customer sees one Family Deal product, opens it, chooses the required components, and adds the complete bundle to the cart.

## B. Promotions and coupons

These are different from combos.

| Promotion           | Example                |
| ------------------- | ---------------------- |
| Percentage discount | 20% off pizza          |
| Fixed discount      | Rs. 300 off            |
| Buy one get one     | Buy 1 pizza, get 1     |
| Free delivery       | Orders above Rs. 2,000 |
| Coupon code         | MELT20                 |
| Time-based offer    | Lunch discount         |

In Admin, the owner configures:

- Promotion name.
- Discount type.
- Discount amount.
- Eligible products or categories.
- Minimum order amount.
- Start and end date.
- Usage limits.
- Coupon code, if required.
- Whether it can combine with another discount.

The system validates the promotion when the customer applies it or meets its automatic conditions.

Important: A combo defines what the customer buys together. A promotion changes the price of eligible purchases. We should not mix their underlying rules.

# 5. Complete customer journey — From product to cart

Now let's connect everything.

## Customer ordering example

1. Customer opens the menu

   Sees Pizza, Burgers, Drinks, Bread and other categories.
2. Clicks Chicken Tikka Pizza

   Product details open in a modal or bottom sheet.
3. Selects variant

   Large Pizza — Rs. 1,200.
4. Selects modifiers

   Cheese +Rs. 150, Chicken +Rs. 200.
5. Sees recommended add-ons

   Coca-Cola +Rs. 150.
6. Clicks Add to Cart

   The configured product is added.
7. Sticky bottom cart appears

   Shows item count and subtotal.
8. Customer opens cart

   Reviews products, extras, quantities and offers.
9. Checkout

   Enters contact and delivery details and selects payment.
10. Place Order

    Backend validates and saves the order. Restaurant receives it in the admin dashboard.

## 6. How the cart must store everything

This is an important technical detail.

A cart must not simply store:

`Chicken Tikka Pizza — Rs. 1,200`

It must store the customer's complete configuration.

For example:

Chicken Tikka Pizza

Large · Quantity 1

| Selection     | Price     |
| ------------- | --------- |
| Large Pizza   | Rs. 1,200 |
| Extra Cheese  | +Rs. 150  |
| Extra Chicken | +Rs. 200  |
| Coca-Cola     | +Rs. 150  |
| Total         | Rs. 1,700 |

The order line must preserve:

- Product ID and name.
- Selected variant.
- Selected modifiers.
- Selected add-on products.
- Quantity.
- Price of each selection.
- Final configured unit price.
- Special instructions, if supported.

The system should save a price snapshot when the order is placed. If the owner changes the pizza price tomorrow, yesterday's order must still show the original amount.

The same applies to combos and discounts.

## 7. How everything connects technically

Here is the complete relationship between our data entities.

\#chatgpt-mermaid-\_r_15v\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_15v\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_15v\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_15v\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_15v\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_15v\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_15v\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_15v\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_15v\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_15v\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_15v\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_15v\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_15v\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_15v\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_15v\_ p{margin:0;}#chatgpt-mermaid-\_r_15v\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_15v\_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_15v\_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_15v\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_15v\_ .label text,#chatgpt-mermaid-\_r_15v\_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_15v\_ .node rect,#chatgpt-mermaid-\_r_15v\_ .node circle,#chatgpt-mermaid-\_r_15v\_ .node ellipse,#chatgpt-mermaid-\_r_15v\_ .node polygon,#chatgpt-mermaid-\_r_15v\_ .node path{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_15v\_ .rough-node .label text,#chatgpt-mermaid-\_r_15v\_ .node .label text,#chatgpt-mermaid-\_r_15v\_ .image-shape .label,#chatgpt-mermaid-\_r_15v\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_15v\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_15v\_ .rough-node .label,#chatgpt-mermaid-\_r_15v\_ .node .label,#chatgpt-mermaid-\_r_15v\_ .image-shape .label,#chatgpt-mermaid-\_r_15v\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_15v\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_15v\_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_15v\_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_15v\_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-\_r_15v\_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-\_r_15v\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_15v\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_15v\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_15v\_ .labelBkg{background-color:rgba(0, 0, 0, 0.5);}#chatgpt-mermaid-\_r_15v\_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-\_r_15v\_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_15v\_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_15v\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_15v\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_15v\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_15v\_ .icon-shape,#chatgpt-mermaid-\_r_15v\_ .image-shape{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_15v\_ .icon-shape p,#chatgpt-mermaid-\_r_15v\_ .image-shape p{background-color:rgb(0, 0, 0);padding:2px;}#chatgpt-mermaid-\_r_15v\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_15v\_ .image-shape .label rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_15v\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_15v\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_15v\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_15v\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_15v\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_15v\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_15v\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_15v\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_15v\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_15v\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_15v\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_15v\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_15v\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_15v\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_15v\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_15v\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_15v\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_15v\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_15v\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_15v\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_15v\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_15v\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_15v\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_15v\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-width:1px;}#chatgpt-mermaid-\_r_15v\_ .node rect,#chatgpt-mermaid-\_r_15v\_ .node circle,#chatgpt-mermaid-\_r_15v\_ .node ellipse,#chatgpt-mermaid-\_r_15v\_ .node polygon,#chatgpt-mermaid-\_r_15v\_ .node path{fill:rgb(0, 40, 77);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_15v\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_15v\_ .mermaid-decision .label-container{fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-dasharray:2,2;}#chatgpt-mermaid-\_r_15v\_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_15v\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_15v\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}Restaurant MenuCategoriesProductsVariantsProduct Modifier AssignmentsModifier GroupsModifier OptionsAdd-on Group AssignmentsAdd-on GroupsExisting ProductsCombosCombo SlotsPromotionsEligibility RulesCustomer Product ViewCustomer Deal ViewCartCheckoutOrder SnapshotRestaurant Admin Orders

Notice something important: categories, products, modifier groups, add-ons, combos and promotions are separate records connected through relationships.

This is what makes the system manageable.

# 8. Final Admin Dashboard structure I recommend

This is the actual structure I recommend we build for the restaurant owner.

| Admin menu      | What the owner manages                     |
| --------------- | ------------------------------------------ |
| Dashboard       | Sales and overview                         |
| Orders          | Incoming and previous orders               |
| Categories      | Menu organization                          |
| Products        | Main menu products                         |
| Variants        | Sizes, weights and portions                |
| Modifier Groups | Extras, toppings, sauces                   |
| Add-on Groups   | Recommended additional products            |
| Combos & Deals  | Bundled products                           |
| Promotions      | Discounts and coupon codes                 |
| Availability    | Stock and product availability             |
| Settings        | Prices, taxes, hours and business settings |

These are separate management screens, but they all work together.

# 9. The most important rules we must implement

I want the following behavior built into the final system:

1. An extra can be reused by multiple products.
2. A standalone product can also be used as an add-on.
3. Every product controls which modifier groups appear.
4. Required selections must be completed before adding to cart.
5. Minimum and maximum selection limits must be enforced.
6. Prices update automatically when selections change.
7. Combos must validate their required components.
8. Promotions must validate their conditions.
9. Cart editing must preserve the customer's selections.
10. Checkout must revalidate prices, availability and discounts.
11. Orders must retain historical product and price snapshots.

# 10. Let's check your understanding

Before we move into database design and actual implementation, I want to make sure these concepts are clear.

Restaurant Menu Management Quiz

0/4 answered

1\. You create Coca-Cola 500ml in the Drinks category. You also want it to appear as a pizza add-on. What should you do?

Create another Coca-Cola product

Reuse the existing Coca-Cola product in an Add-on Group

Create a modifier called Coca-Cola



2\. Extra Cheese on a pizza should normally be what?

A category

A modifier option

A promotion



3\. A Family Deal includes two pizzas, garlic bread and a drink at one bundle price. What is this?

A modifier group

A coupon

A combo/bundle



4\. Where should the selected pizza size and extras be saved when the customer adds the product?

Only in the product catalogue

In the configured cart line item

Only in the customer's profile



Check my answers

My final recommendation: We should design the Admin Menu Management system first, because it controls what customers see. Once its relationships are correct, the customer product popup, add-ons, deals, cart and checkout can all use the same data without hardcoding anything.

That's the proper way to build a complete restaurant ordering system. 🤝