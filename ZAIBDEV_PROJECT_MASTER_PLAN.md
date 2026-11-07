# ZAIBDEV — Khyber Shinwari Tikka & Universal Restaurant Platform

> **Document type:** Master Product Brief, Project Memory & AI/Developer Handover  
> **Repository:** https://github.com/ZaibHusan/Khyber-Shinwari-Tikka  
> **Project owner:** Zaib (final decision-maker)  
> **Last updated:** 2026-11-08  
> **Status:** Active client-first prototype; requirements are evolving.

**Purpose:** This is the central reference for what we are building, what has been decided, what is only an idea, our technical standards, and how future chats and team members should work. Read it before proposing or changing project code.

---

## 1. Executive summary

We are building the real client's restaurant ordering website for **Khyber Shinwari Tikka**. At the same time, we want its underlying architecture to become the foundation of a reusable universal restaurant platform.

Our strategy is **client first, universal by design**:

1. Deliver the real client's approved requirements.
2. Build reusable modules and configurable business rules wherever practical.
3. Reuse the platform for future restaurant clients through configuration and limited client-specific changes.

Do not sacrifice the real client's requirements for hypothetical SaaS features. Do not over-engineer before a real need is established.

## 2. Product vision

Create a premium, mobile-first restaurant ordering experience that feels continuous and app-like. Customers should be able to browse, customize, add items and complete an order without feeling they are navigating unrelated pages.

Expected customer journey (subject to client confirmation):

1. Open the restaurant website and understand the brand.
2. Choose delivery or pickup, if supported.
3. Select a location/branch, if required.
4. Browse menu categories and products.
5. Open product details and choose variants or modifiers.
6. Add products to a shared cart.
7. Review items, charges and availability.
8. Enter contact and fulfillment details.
9. Choose an available payment method.
10. Submit the order and receive confirmation/status information.

“Single-page experience” means a continuous customer journey. It does not mean every feature must be placed in one giant component. Use sections, drawers, modals or routes when they improve clarity.

## 3. Confirmed design decisions and current prototype

### Preserve founder-created work

The following work was created by Zaib and is approved to keep:

- **Hero section:** Preserve the existing founder-created design.
- **Sticky category bar:** Preserve the existing founder-created design.
- The sticky bar should let a customer click a category and smoothly scroll to its matching section.
- The sticky navigation should remain accessible during browsing.
- Active category state should stay synchronized with the section currently visible while scrolling.
- We will connect these sections and build the remaining experience together.

Do not redesign or remove these parts without Zaib's approval.

### Temporary demo/testing content

- Other menu/product sections and components in the current prototype may be testing/demo content.
- Zaib may remove the temporary demo content himself.
- Do not treat temporary demo content as approved final design, product behavior or client content.
- Do not confuse demo code with the approved hero and sticky bar.
- Before removing code, identify dependencies and confirm the exact scope with Zaib.

### Design principles

- Mobile-first; validate phone behavior before desktop refinements.
- Premium, clear, fast and accessible.
- Smooth category scrolling and useful sticky navigation.
- Clear product names, images, descriptions, prices and availability.
- Product options must be understandable before adding to cart.
- Cart access and order total should be easy to find.
- Avoid unnecessary transitions and checkout friction.
- Include loading, empty, error, unavailable and success states.
- Respect reduced-motion preferences and browser zoom/accessibility settings.

## 4. Competitive references

### Primary ordering UX reference

**Nando's Pakistan:** https://order.nandos.pk/

Study its mobile customer journey from the first screen through ordering and checkout:
- Delivery/pickup entry.
- Location and branch selection.
- Menu browsing and category navigation.
- Product cards and detail/customization.
- Cart behavior and checkout.
- Signup/account prompts and customer details.
- Visual hierarchy, responsive behavior and interaction quality.

Our target is comparable quality or better, with meaningful usability improvements. Do not copy Nando's brand identity, text, assets, menu or proprietary design. Khyber Shinwari Tikka's approved requirements and identity always take priority.

### Other supplied inspiration/client references

These were supplied as references. Their ownership, current website behavior and relationship to Indolj must be verified before making claims:

- PJam — https://pjam.pk/
- Nando's Pakistan — https://www.nandos.pk/
- AJ — https://www.aj.com/
- The Waffle Bar — https://thewafflebar.pk/
- Pizza Hut Pakistan — https://www.pizzahut.com.pk/
- LalQila — https://www.lalqila.com/
- Eat App — https://www.eatapp.co/
- Traditional/Royal restaurant — supplied URL https://www.example.com/ is a placeholder; real URL needed.
- Xander's — https://xanders.com.pk/
- Wraplab — https://wraplab.pk/
- Anarkali — supplied URL https://anarkali.com.pk/; verify official domain.
- Rehmat-e-Shereen — https://rehmateshereen.com/
- TAO Panasian — https://taopanasian.com/
- Brooklyn Pizza — https://brooklynpizza.com.pk/
- Big Bash — https://bigbash.pk/
- HomeShopping — https://homeshopping.pk/

Treat these as research inspiration, not confirmed client requirements. Never claim a complete live workflow was tested unless it was actually tested.

## 5. Planned product modules

These are platform capabilities to consider and phase according to the real client's requirements. They are not all confirmed MVP scope.

### Customer experience
- Restaurant-branded website and content sections.
- Branch/location selection.
- Delivery and pickup.
- Dynamic menu categories.
- Product listing, search and detail view.
- Product variants (size, weight, serving, etc.).
- Required and optional modifiers/add-ons.
- Configurable combos, bundles and deals.
- Cart, quantity changes and item removal.
- Promo codes/discounts, if required.
- Guest checkout and customer accounts, if required.
- Customer addresses and order history, if required.
- Payment method selection.
- Order confirmation and status/tracking, if required.
- Contact, FAQ, policy and footer content.

### Restaurant operations/admin
- Restaurant and brand settings.
- Branch management.
- Menu/category/product management.
- Variant, modifier and combo management.
- Price and availability controls.
- Operating hours and temporary closures.
- Delivery zones, charges and minimum order rules.
- Pickup configuration.
- Order management and status updates.
- Staff accounts and role-based permissions.
- Reporting and operational dashboard.

### Optional later modules
Build only when justified by client demand:
- Loyalty and rewards.
- CRM and marketing.
- Rider assignment/fleet management.
- POS integrations.
- Reservations and table management.
- QR ordering.
- Self-service kiosks.
- Digital menu boards.
- Advanced analytics.

## 6. Universal / multi-tenant principles

The system should support multiple restaurant brands through shared code and configurable data.

Potential tenant-level settings:
- Brand name, logo, colors, fonts and theme.
- Domain/subdomain.
- Branches and service areas.
- Menus, categories and products.
- Branch-specific prices and availability.
- Operating hours.
- Delivery/pickup rules and charges.
- Taxes, discounts and payment methods.
- Content pages, banners and contact information.
- Enabled modules and feature flags.

Architecture principles:
- Prefer configuration over duplicated implementations.
- Keep each tenant's data securely isolated.
- Do not assume all restaurants have identical menus or operations.
- Model flexible product options without hard-coding one restaurant's menu.
- Keep client-specific customization explicit and maintainable.
- Do not generalize abstractions without a real use case.

Examples: a pizza restaurant may need size/crust/toppings; a Shinwari restaurant may need serving or weight variants; a wrap restaurant may need meal bundles and selectable sides. Represent these through configurable product/option data.

## 7. Frontend architecture standard — preferred four-step workflow

Follow this workflow:

1. **Axios instance — api.js:** central base URL, headers, credentials and shared HTTP configuration.
2. **Redux slice:** shared application state, loading/error status and pure reducers.
3. **Custom hooks:** encapsulate API calls, dispatching, state selection and data access.
4. **Pages/components:** consume hooks; do not import or call Axios directly.

Rules:
- Pages/components must not make direct Axios requests.
- Redux slices focus on state and reducers, not UI logic.
- API orchestration belongs in the custom hook layer, unless Zaib approves another pattern that preserves separation of concerns.
- Centralize loading and error handling.
- Avoid duplicated requests and business logic.
- Use shared state for data that multiple components need.
- Currency changes must refresh all currency-dependent data and totals.
- Keep components reusable and focused.
- Inspect existing dependencies and structure before adding libraries.

Flow:
- UI calls a custom hook.
- Hook uses the configured Axios instance.
- API response is dispatched to Redux.
- Components read shared state through hooks.

## 8. Backend and data direction

Backend implementation must be checked in the current repository; do not assume planned files are complete.

Expected responsibilities:
- Authentication and authorization.
- Tenant/restaurant and branch configuration.
- Menu/category/product APIs.
- Variants, modifiers and combo rules.
- Pricing, taxes, delivery and availability validation.
- Cart/order validation and order creation.
- Payment integration and payment status.
- Order status lifecycle.
- Admin/staff permissions.
- Security and audit controls.

The backend must validate final prices, availability, fees, discounts and order totals. Never trust totals submitted by the browser.

Use environment variables for secrets. Never commit API keys, tokens, passwords or credentials.

## 9. Suggested delivery roadmap

Confirm scope and priorities with Zaib at each phase.

### Phase 0 — Foundation
- Preserve the founder-created hero and sticky category bar.
- Identify temporary demo code and its dependencies.
- Confirm approved brand assets, content, menu, prices and client requirements.
- Align documentation, API contracts and folder structure.

### Phase 1 — Customer website and menu
- Complete the homepage around the approved hero.
- Connect sticky categories to real menu sections.
- Build reusable category and product components.
- Add product detail/customization.
- Add search and loading/empty/error states.
- Validate mobile behavior.

### Phase 2 — Cart and checkout
- Implement shared cart state and suitable persistence.
- Synchronize navbar/cart count and cart drawer.
- Support quantities, removal, modifiers and validation.
- Add branch and delivery/pickup selection as required.
- Calculate fees, taxes and discounts using authoritative rules.
- Implement customer details, payment selection and order confirmation.

### Phase 3 — Backend and restaurant admin
- Implement APIs and secure data models.
- Add order management.
- Add branch, menu and product administration.
- Add staff roles and operational settings.
- Integrate payment methods after client confirmation.

### Phase 4 — Production readiness
- Accessibility and responsive QA.
- Performance and image optimization.
- Error handling and observability.
- Automated tests for critical flows.
- Security review.
- Deployment configuration and documentation.

### Phase 5 — Universal platform evolution
- Extract tenant/brand configuration.
- Add feature flags and reusable onboarding.
- Validate the platform with a second restaurant before over-generalizing.
- Document tenant isolation and operational support.

## 10. Repository status and prototype context

Repository: https://github.com/ZaibHusan/Khyber-Shinwari-Tikka

The repository was shared publicly by Zaib for project understanding. A previous source review described it as an early frontend demo/prototype, not a production ordering platform.

Previously observed context (re-check the live branch before relying on it):
- React/Vite frontend and a main homepage flow.
- Founder-created hero and sticky category bar should remain.
- Other menu/product areas may be temporary testing/demo content.
- Some menu/cart behavior existed as local demo behavior.
- API/menu-data files and several component placeholders were reported incomplete at the time of review.
- A production backend, authentication, order persistence, payment flow and admin system were not verified.
- The prior review was not a local runtime/build/test verification.

Repository state changes. Inspect the current branch and files before coding. Do not present old findings as current facts without rechecking.

## 11. Team roles

- **Zaib — Founder/Product Owner:** final decisions, client requirements and approvals.
- **Chief Product Manager:** requirements, prioritization, scope, acceptance criteria and product consistency.
- **UI/UX Master:** mobile-first journeys, visual system, interaction patterns and accessibility.
- **React Master:** frontend architecture, components, state, hooks and integration.
- **Backend Master:** data models, APIs, business rules, security and integrations.

For handoffs, provide clear scope, expected behavior, constraints, acceptance criteria and dependencies.

## 12. Working and communication rules

- Communicate like a practical team member.
- Keep routine answers short, clear and professional.
- Avoid unnecessary explanations and repeated summaries.
- Ask only essential clarification questions.
- Distinguish **confirmed requirements**, **assumptions**, **recommendations** and **pending decisions**.
- Never invent client requirements, prices, policies, integrations or business rules.
- Check repository files and project documentation before starting work.
- Never claim to have inspected, tested, deployed, committed or changed something unless it actually happened.
- Prefer small, reviewable changes.
- Explain risks and ask before changing architecture or approved design.
- Do not replace founder-created work without approval.
- Inspiration-site features are not automatically client scope.
- Client requirements outrank competitor inspiration.

## 13. GitHub safety and change control

- The repository is valuable project work.
- **Never delete the entire repository.**
- Never perform destructive actions such as repository deletion, branch deletion, mass file deletion, history rewriting, force pushing or broad destructive cleanup based on an ambiguous instruction.
- For destructive changes, stop and obtain explicit confirmation from Zaib describing the exact target and impact.
- Prefer a new branch and pull request for substantial changes.
- Inspect diffs before committing.
- Fetch and review an existing file before replacing it.
- Never store authentication PINs, passwords, tokens or secrets in this document or source control.

## 14. Decision log

### Confirmed decisions
- Khyber Shinwari Tikka is the real first client project.
- This project should form the foundation of a reusable universal restaurant platform.
- Client-first delivery takes priority over speculative universal features.
- Nando's Pakistan ordering UX is the primary competitive reference.
- Mobile-first, continuous ordering is the design direction.
- Preserve the founder-created hero section.
- Preserve the founder-created sticky category bar.
- Sticky category clicks should scroll to the matching section.
- Other current demo/testing sections are not necessarily approved and may be removed by Zaib.
- Preferred API workflow: Axios instance → Redux slice → custom hook → UI.
- Zaib has final decision-making authority.
- Communication should be concise, clear and team-oriented.

### Recommendations, not approved requirements
- Specific backend framework/database.
- Exact authentication and OTP method.
- Exact payment gateway and online payment scope.
- Delivery provider/integration.
- Reservation, POS, loyalty and rider modules.
- Multi-tenant billing/subscription model.
- Final page list and exact checkout steps.

### Pending client decisions
- Approved logo, colors, typography and brand assets.
- Final menu, descriptions, prices, variants and modifiers.
- Branch list, opening hours and service areas.
- Delivery/pickup rules, fees and minimum order.
- Taxes, discounts and cancellation/refund policies.
- Payment methods (such as COD or local wallet/bank options).
- Customer account versus guest checkout requirements.
- Order status and notification channels.
- Admin roles and reporting needs.
- Hosting, domain and deployment requirements.

Update this decision log as decisions are confirmed. Never silently turn recommendations into requirements.

## 15. Definition of success

The first client receives a reliable, polished restaurant ordering experience that meets confirmed requirements. Its foundation is reusable without being over-engineered, configurable for different restaurant brands, mobile-first, accessible, secure and maintainable.

**Product standard: Deliver the real client's needs first; build reusable foundations as we go.**
