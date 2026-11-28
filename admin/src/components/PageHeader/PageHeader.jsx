import React from "react";
import "./PageHeader.css";

export default function PageHeader({
  tag,
  title,
  subtitle,
  actions,
  bgImage = "/images/header-bg.jpg",
  showLogo = true,
}) {
  return (
    <header className="ph-banner">
      {/* Background image + dual readability/fade scrim */}
      <div
        className="ph-bg"
        style={{ backgroundImage: `url("${bgImage}")` }}
        aria-hidden="true"
      />
      <div className="ph-fade" aria-hidden="true" />

      <div className="ph-content">
        <div className="ph-text-col">
          {tag && <span className="ph-tag">{tag}</span>}
          <h1 className="ph-title">{title}</h1>
          {subtitle && <p className="ph-subtitle">{subtitle}</p>}
        </div>

        <div className="ph-right-col">
          {showLogo && (
            <div className="ph-logo-badge" title="Khyber Shinwari Tikka">
              <img src="/images/logo.png" alt="Khyber Shinwari Tikka" />
            </div>
          )}
          {actions && <div className="ph-actions-row">{actions}</div>}
        </div>
      </div>
    </header>
  );
}
