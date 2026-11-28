# Khyber Shinwari Tikka --- UI & CSS Guide for AI Agents

## Design direction

-   Create a clean, modern restaurant ordering website.
-   Use the attached Melting Spot screenshots as the main visual
    reference.
-   Take inspiration from Nando's for the ordering journey and
    category/product browsing.
-   Do not copy their logo, exact layouts, text, images or branding.
-   Our website must have its own Khyber Shinwari identity.

## Colors --- White & Chili Red

-   Main background: White `#FFFFFF`
-   Primary brand red: Chili Red `#C83D2D`
-   Red hover: `#A92F24`
-   Light red background: `#FBE9E6`
-   Main text: Charcoal `#252321`
-   Secondary text: `#77716A`
-   Soft border: `#EAEAEA`
-   Optional warm section background: Buttercream `#F8F2E8`
-   Gold `#D9A441` may be used very rarely.

### Color use

-   Keep the website mostly white.
-   Use red for category pills, main buttons, active states, prices and
    offer highlights.
-   Use dark text on white backgrounds.
-   Use light red only for subtle selected states or backgrounds.
-   Use black/charcoal for the sticky cart and strong text.
-   Do not make the whole website dark.
-   Do not overuse gold, gradients or extra colors.

## UI style

-   Clean white layout with generous spacing.
-   Red rounded category pills in a horizontal scrollable bar.
-   Clear active category state.
-   Large promotional banners with attractive food images.
-   White product cards with subtle borders or soft shadows.
-   Product name and description on the left; food image and price
    clearly visible.
-   Red price and discount labels.
-   Simple plus/Add button on each product card.
-   Floating or sticky cart near the bottom, easy to reach.
-   Use a black/charcoal cart surface with white text and a clear red
    accent where needed.
-   Keep header simple: logo, branch/contact details and cart.
-   Use clear food photography; avoid cluttered cards.
-   Keep product details in a modal or mobile bottom sheet.
-   Make variants and extras easy to select.
-   Keep checkout short and clear.

## Typography

-   Use Manrope for body text, navigation, prices, buttons and admin.
-   Use Barlow Condensed only for selected large headings.
-   Use bold, readable product names and prices.
-   Load fonts once globally.

## Responsive design --- mobile first

-   Build mobile layout first, then adapt it for tablet and desktop.
-   Make category pills scroll horizontally on small screens.
-   Product cards should become a clean single-column or suitable
    compact grid on mobile.
-   Keep the cart fixed/sticky near the bottom without covering content.
-   Make buttons and touch targets easy to tap (around 44px minimum).
-   No horizontal page overflow, overlapping or clipped text.
-   Test mobile, tablet, laptop and large desktop sizes.
-   Do not rely on hover effects; mobile users do not have hover.

## Plain CSS rules

-   Write plain CSS only.
-   Do not use Tailwind, Bootstrap or CSS-in-JS unless Zaib approves.
-   Do not use CSS variables/custom properties for the design palette.
-   Write the approved HEX colors directly in CSS.
-   Keep global styles in `src/index.css` and import it once from the
    existing app entry file.
-   Keep each page/component's styles in its own CSS file.
-   Use clear, component-specific class names.
-   Use Flexbox and CSS Grid for layouts.
-   Use media queries for responsive design.
-   Avoid unnecessary absolute positioning, excessive `!important`,
    heavy shadows and decorative animations.
-   Follow the existing project structure.

## Final instruction

Keep the website white, clean and red-focused, following the attached
visual reference. Make it mobile-first and fully responsive on PC. Keep
ordering simple, food images prominent, product cards clear and the cart
easy to access. Build an original Khyber Shinwari design, not a copy of
Melting Spot or Nando's.
