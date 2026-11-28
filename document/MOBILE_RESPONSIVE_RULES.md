# Khyber Shinwari Tikka — Mobile-First Responsive UI Rules

> **Document Type:** UI/UX & CSS Engineering Standard  
> **Applies To:** Admin Dashboard (`/admin`) & Customer Ordering Website (`/frontend`)  
> **Core Principle:** Over 80% of restaurant customers and admins use mobile phones. Always design for `360px–430px` screens first, then scale up cleanly to tablets and desktops.

---

## 1. Bottom Sheet Modals (Instead of Centered Popups on Phones)

On mobile (`<= 640px`), never float a tall form in the center of the screen. Use a **Bottom Sheet** with **Backdrop Blur** and **Sticky Header/Footer**:

* **Backdrop Blur:** `background: rgba(37, 35, 33, 0.62); backdrop-filter: blur(4px);` keeps the user visually grounded on the page behind the sheet.
* **Top Breathing Gap:** Anchor to the bottom (`align-items: flex-end`) with `max-height: 92dvh` and rounded top corners (`border-radius: 18px 18px 0 0`).
* **Slide-Up Motion:** Smooth `0.22s ease-out` slide from `translateY(100%)` to `translateY(0)`.
* **Sticky Header & Sticky Footer:** The title bar and action buttons (`Cancel` / `Save`) stay pinned at the top and bottom while **only the middle form scrolls** (`overflow-y: auto`).
* **iPhone Safe Area:** Add `padding-bottom: calc(12px + env(safe-area-inset-bottom, 0px))` on sticky footers so the iPhone home bar never covers buttons.

---

## 2. Prevent iOS Safari Auto-Zoom (`16px` Input Rule)

* **Rule:** Every `<input>`, `<select>`, and `<textarea>` on mobile (`<= 640px`) **must have `font-size: 16px`**.
* **Why:** iOS Safari automatically zooms in the entire page whenever a user taps an input with `font-size < 16px`, breaking the layout.

---

## 3. Thumb-Friendly Touch Targets (`44px` Minimum)

* Every clickable button, select dropdown, checkbox row, and modal action button must have a minimum height of **`44px`** on mobile.
* In modal footers on phones, give `Cancel` and `Save` buttons `flex: 1` so they split the width evenly and are effortless to tap with either thumb.

---

## 4. Never Force Wide Tables on Mobile

* **Desktop (`> 768px`):** Use clean multi-column data tables.
* **Mobile (`<= 768px`):** Hide the wide table (`display: none`) and show stacked **Mobile Cards** (`display: flex; flex-direction: column; gap: 12px;`) showing Photo + Title + Price + Status Pill + Edit/Delete cleanly without horizontal scrolling.

---

## 5. Always Use `dvh` Instead of `vh`

* Use **`100dvh`** / **`92dvh`** (Dynamic Viewport Height) instead of `vh`.
* **Why:** On mobile Chrome and Safari, `100vh` ignores the browser's top/bottom address bar, which cuts off bottom buttons. `dvh` adjusts automatically.

---

## 6. Horizontal Scrollable Tabs & Chips

* When showing many filter tabs (`All`, `Soft Drink`, `Mineral Water`, `Lassi`, etc.):
  * Outer container: `overflow-x: auto; -webkit-overflow-scrolling: touch;`
  * Inner flex row: `display: flex; gap: 8px; min-width: max-content;`
* Tabs stay on one clean swipeable row instead of wrapping into 4 messy lines.

---

## 7. Full-Bleed Edge-to-Edge Headers & Bottom Nav Clearance

* Keep outer dashboard content at `padding: 0;` so `<PageHeader />` sits flush to the top, left, and right edges.
* On mobile (`<= 767px`), keep **`padding-bottom: 84px`** on `.dashboard-content` so the fixed mobile bottom navigation bar never covers the last card.

---

## 8. Copy-Paste Mobile Bottom Sheet CSS Template

Use this exact CSS pattern whenever creating a new modal in Admin or Frontend:

```css
/* Desktop Default */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(37, 35, 33, 0.62);
  backdrop-filter: blur(4px);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.modal-window {
  background: #FFFFFF;
  border-radius: 18px;
  width: 100%;
  max-width: 560px;
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.22);
}

.modal-scroll-body {
  padding: 18px 20px;
  overflow-y: auto;
  flex: 1;
}

.modal-footer {
  padding: 14px 20px;
  background: #FFFFFF;
  border-top: 1px solid #EAEAEA;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  flex-shrink: 0;
}

/* Mobile Bottom Sheet Override */
@media (max-width: 640px) {
  .modal-backdrop {
    padding: 0;
    align-items: flex-end;
  }

  .modal-window {
    max-width: 100%;
    max-height: 92dvh;
    border-radius: 18px 18px 0 0;
    animation: sheetSlideUp 0.22s ease-out;
  }

  @keyframes sheetSlideUp {
    from { transform: translateY(100%); }
    to   { transform: translateY(0); }
  }

  .modal-window input,
  .modal-window select,
  .modal-window textarea {
    font-size: 16px;
    min-height: 44px;
  }

  .modal-footer {
    padding: 12px 14px calc(12px + env(safe-area-inset-bottom, 0px));
  }

  .modal-footer button {
    flex: 1;
    min-height: 44px;
  }
}
```
