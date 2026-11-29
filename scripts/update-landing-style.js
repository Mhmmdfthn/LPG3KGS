import fs from 'node:fs'

const styleContent = `<style scoped>
/* ==========================================================================
   LANDING PAGE STYLES - PANGKALAN LPG BERKAH JAYA
   Compact, Modern, Cohesive & Mobile-First
   ========================================================================== */

/* Root & Smooth Scroll */
.landing-page-root {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #FAFAFA;
  color: #18181B;
  font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
  scroll-behavior: smooth;
  overflow-x: hidden;
}

/* Offset anchor scrolling so sticky header doesn't cover section headings */
#katalog,
#alur,
#operasional {
  scroll-margin-top: 68px;
}

@media (min-width: 1024px) {
  #katalog,
  #alur,
  #operasional {
    scroll-margin-top: 76px;
  }
}

/* ==========================================================================
   1. STICKY HEADER & RESPONSIVE NAVIGATION
   ========================================================================== */
.landing-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background-color: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid #E4E4E7;
  height: 54px;
  transition: height 150ms ease;
}

@media (min-width: 768px) {
  .landing-header {
    height: 62px;
  }
}

.header-inner {
  max-width: 1140px;
  margin: 0 auto;
  padding: 0 12px;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

@media (min-width: 640px) {
  .header-inner {
    padding: 0 18px;
    gap: 12px;
  }
}

@media (min-width: 1024px) {
  .header-inner {
    padding: 0 24px;
    gap: 16px;
  }
}

/* Brand Link */
.brand-link {
  display: flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  min-width: 0;
  flex-shrink: 1;
}

.brand-logo-box {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background-color: #059669;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 1px 3px rgba(5, 150, 105, 0.2);
  transition: all 150ms ease;
  flex-shrink: 0;
}

@media (min-width: 768px) {
  .brand-logo-box {
    width: 36px;
    height: 36px;
    border-radius: 10px;
  }
}

.brand-link:hover .brand-logo-box {
  background-color: #047857;
}

.flame-svg {
  width: 16px;
  height: 16px;
  stroke: #ffffff;
}

@media (min-width: 768px) {
  .flame-svg {
    width: 19px;
    height: 19px;
  }
}

.brand-text-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.brand-title {
  display: flex;
  flex-direction: column;
  font-weight: 800;
  font-size: 11.5px;
  line-height: 1.15;
  letter-spacing: -0.01em;
}

.brand-line-1 {
  color: #09090B;
  white-space: nowrap;
}

.brand-line-2 {
  color: #059669;
  white-space: nowrap;
}

@media (min-width: 640px) {
  .brand-title {
    display: inline;
    font-size: 15px;
    line-height: 1.2;
    letter-spacing: -0.02em;
  }
  .brand-line-1 {
    display: inline;
  }
  .brand-line-2 {
    display: inline;
    margin-left: 4px;
  }
}

@media (min-width: 1024px) {
  .brand-title {
    font-size: 15.5px;
  }
}

.text-emerald {
  color: #059669;
}

.brand-subtitle {
  font-size: 11px;
  font-weight: 500;
  color: #71717A;
  margin-top: 1px;
  display: none;
}

@media (min-width: 640px) {
  .brand-subtitle {
    display: block;
  }
}

/* Desktop Navigation Menu */
.nav-menu {
  display: none;
  align-items: center;
  gap: 22px;
  font-size: 13px;
  font-weight: 600;
  color: #52525B;
}

@media (min-width: 768px) {
  .nav-menu {
    display: flex;
  }
}

@media (min-width: 1024px) {
  .nav-menu {
    gap: 28px;
    font-size: 13.5px;
  }
}

.nav-item {
  color: #52525B;
  text-decoration: none;
  padding: 4px 0;
  transition: color 150ms ease;
}

.nav-item:hover {
  color: #059669;
}

/* Header Actions */
.header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

@media (min-width: 640px) {
  .header-actions {
    gap: 8px;
  }
}

.btn-login-main {
  background-color: #09090B;
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 600;
  padding: 6px 11px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  border: none;
  transition: all 150ms ease;
  min-height: 32px;
  flex-shrink: 0;
}

.btn-login-main .icon-arrow {
  display: none;
}

@media (min-width: 640px) {
  .btn-login-main {
    font-size: 13px;
    padding: 7px 16px;
    border-radius: 10px;
    min-height: 36px;
    gap: 6px;
  }
  .btn-login-main .icon-arrow {
    display: inline-block;
  }
}

.btn-login-main:hover {
  background-color: #059669;
}

.btn-dashboard {
  background-color: #059669;
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  border: none;
  transition: background-color 150ms ease;
  min-height: 32px;
  flex-shrink: 0;
}

@media (min-width: 640px) {
  .btn-dashboard {
    font-size: 12.5px;
    padding: 7px 14px;
    border-radius: 10px;
    min-height: 36px;
    gap: 6px;
  }
}

.btn-dashboard:hover {
  background-color: #047857;
}

.role-badge-text {
  display: none;
}

@media (min-width: 640px) {
  .role-badge-text {
    display: inline;
  }
}

.btn-logout-minimal {
  font-size: 11px;
  font-weight: 600;
  color: #71717A;
  background: none;
  border: 1px solid #E4E4E7;
  padding: 5px 9px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 150ms ease;
  min-height: 32px;
  flex-shrink: 0;
}

@media (min-width: 640px) {
  .btn-logout-minimal {
    font-size: 12px;
    padding: 6px 12px;
    border-radius: 9px;
    min-height: 36px;
  }
}

.btn-logout-minimal:hover {
  color: #DC2626;
  border-color: #FCA5A5;
  background-color: #FEF2F2;
}

.icon-arrow {
  width: 13px;
  height: 13px;
}

/* Mobile Hamburger Toggle Button */
.btn-mobile-menu-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background-color: #F4F4F5;
  border: 1px solid #E4E4E7;
  color: #18181B;
  cursor: pointer;
  transition: all 150ms ease;
  flex-shrink: 0;
  padding: 0;
}

@media (min-width: 768px) {
  .btn-mobile-menu-toggle {
    display: none;
  }
}

.btn-mobile-menu-toggle:hover {
  background-color: #E4E4E7;
}

.menu-icon-svg {
  width: 17px;
  height: 17px;
}

/* Mobile Dropdown Navigation Menu */
.mobile-dropdown-menu {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background-color: #ffffff;
  border-bottom: 1px solid #E4E4E7;
  box-shadow: 0 14px 28px rgba(0, 0, 0, 0.08);
  padding: 10px 12px 14px;
  animation: slideDropdown 160ms ease-out;
}

@keyframes slideDropdown {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (min-width: 768px) {
  .mobile-dropdown-menu {
    display: none !important;
  }
}

.mobile-menu-links {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.mobile-nav-link {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 11px;
  border-radius: 9px;
  font-size: 13px;
  font-weight: 600;
  color: #27272A;
  text-decoration: none;
  transition: background-color 150ms ease;
}

.mobile-nav-link:hover,
.mobile-nav-link:active {
  background-color: #F4F4F5;
  color: #059669;
}

.text-whatsapp {
  color: #047857;
}

.mobile-nav-icon {
  font-size: 14px;
}

.mobile-menu-footer {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #F4F4F5;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.btn-mobile-auth-primary {
  width: 100%;
  padding: 10px;
  border-radius: 9px;
  background-color: #059669;
  color: #ffffff;
  font-weight: 700;
  font-size: 13px;
  border: none;
  cursor: pointer;
  text-align: center;
}

.btn-mobile-auth-primary:hover {
  background-color: #047857;
}

.btn-mobile-auth-secondary {
  width: 100%;
  padding: 9px;
  border-radius: 9px;
  background-color: #F8FAFC;
  border: 1px solid #E2E8F0;
  color: #334155;
  font-weight: 600;
  font-size: 12.5px;
  text-decoration: none;
  text-align: center;
  box-sizing: border-box;
}

.btn-mobile-auth-logout {
  width: 100%;
  padding: 9px;
  border-radius: 9px;
  background-color: #FEF2F2;
  border: 1px solid #FECACA;
  color: #DC2626;
  font-weight: 600;
  font-size: 12.5px;
  cursor: pointer;
}

/* ==========================================================================
   2. HERO SECTION (TIGHT & BALANCED SPACING)
   ========================================================================== */
.landing-main {
  flex: 1 1 auto;
}

.section-hero {
  max-width: 1140px;
  margin: 0 auto;
  padding: 16px 12px 18px;
}

@media (min-width: 640px) {
  .section-hero {
    padding: 20px 18px 22px;
  }
}

@media (min-width: 1024px) {
  .section-hero {
    padding: 22px 24px 22px;
  }
}

.hero-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  align-items: center;
}

@media (min-width: 1024px) {
  .hero-grid {
    grid-template-columns: 1.15fr 0.85fr;
    gap: 32px;
  }
}

.hero-content {
  text-align: left;
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border-radius: 9999px;
  background-color: #ffffff;
  border: 1px solid #E4E4E7;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
  margin-bottom: 8px;
}

.ping-wrap {
  display: flex;
  position: relative;
  width: 7px;
  height: 7px;
}

.ping-circle {
  animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: 9999px;
  background-color: #34D399;
  opacity: 0.75;
}

.ping-dot {
  position: relative;
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  background-color: #10B981;
}

@keyframes ping {
  75%, 100% {
    transform: scale(2);
    opacity: 0;
  }
}

.hero-badge-text {
  font-size: 11px;
  font-weight: 600;
  color: #3F3F46;
}

.hero-heading {
  font-size: 23px;
  font-weight: 800;
  color: #09090B;
  letter-spacing: -0.025em;
  line-height: 1.18;
  margin-bottom: 8px;
  word-break: break-word;
  overflow-wrap: break-word;
}

.mobile-break {
  display: block;
}

@media (min-width: 480px) {
  .hero-heading {
    font-size: 27px;
  }
}

@media (min-width: 640px) {
  .hero-heading {
    font-size: 30px;
    line-height: 1.16;
    margin-bottom: 10px;
  }
  .mobile-break {
    display: none;
  }
}

@media (min-width: 1024px) {
  .hero-heading {
    font-size: 36px;
    line-height: 1.14;
    margin-bottom: 12px;
  }
}

.text-gradient {
  background: linear-gradient(to right, #059669, #0D9488);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.hero-desc {
  font-size: 12.5px;
  color: #52525B;
  line-height: 1.52;
  margin-bottom: 14px;
  font-weight: 400;
}

@media (min-width: 640px) {
  .hero-desc {
    font-size: 13.5px;
    line-height: 1.56;
    margin-bottom: 16px;
  }
}

@media (min-width: 1024px) {
  .hero-desc {
    font-size: 14.5px;
    line-height: 1.58;
    max-width: 520px;
    margin-bottom: 18px;
  }
}

.cta-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

@media (min-width: 480px) {
  .cta-group {
    flex-direction: row;
    align-items: center;
    gap: 10px;
  }
}

.btn-cta-primary {
  background-color: #059669;
  color: #ffffff;
  font-weight: 600;
  font-size: 13px;
  padding: 10px 18px;
  border-radius: 11px;
  border: none;
  box-shadow: 0 4px 12px -3px rgba(5, 150, 105, 0.4);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 150ms ease;
  min-height: 42px;
}

@media (min-width: 1024px) {
  .btn-cta-primary {
    font-size: 13.5px;
    padding: 11px 22px;
    border-radius: 12px;
    min-height: 44px;
  }
}

.btn-cta-primary:hover {
  background-color: #047857;
  transform: translateY(-1px);
}

.btn-cta-secondary {
  background-color: #ffffff;
  color: #27272A;
  font-weight: 600;
  font-size: 13px;
  padding: 10px 16px;
  border-radius: 11px;
  border: 1px solid #E4E4E7;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 150ms ease;
  min-height: 42px;
}

@media (min-width: 1024px) {
  .btn-cta-secondary {
    font-size: 13.5px;
    padding: 11px 20px;
    border-radius: 12px;
    min-height: 44px;
  }
}

.btn-cta-secondary:hover {
  background-color: #F4F4F5;
  color: #09090B;
}

.icon-cta {
  width: 14px;
  height: 14px;
}

.trust-metrics {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #E4E4E7;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

@media (min-width: 640px) {
  .trust-metrics {
    margin-top: 16px;
    padding-top: 14px;
    gap: 14px;
  }
}

@media (min-width: 1024px) {
  .trust-metrics {
    margin-top: 20px;
    padding-top: 14px;
    gap: 20px;
  }
}

.metric-item {
  text-align: left;
  min-width: 0;
}

.metric-val {
  font-size: 12.5px;
  font-weight: 800;
  color: #09090B;
  line-height: 1.2;
}

@media (min-width: 480px) {
  .metric-val {
    font-size: 14px;
  }
}

@media (min-width: 1024px) {
  .metric-val {
    font-size: 16px;
  }
}

.metric-lbl {
  font-size: 10px;
  color: #71717A;
  margin-top: 2px;
  line-height: 1.3;
}

@media (min-width: 640px) {
  .metric-lbl {
    font-size: 11px;
  }
}

@media (min-width: 1024px) {
  .metric-lbl {
    font-size: 11.5px;
    margin-top: 3px;
  }
}

/* HERO IMAGE CARD */
.hero-visual {
  width: 100%;
}

.hero-card-img {
  position: relative;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid #E4E4E7;
  box-shadow: 0 4px 14px -2px rgba(0, 0, 0, 0.05);
  background-color: #F4F4F5;
  aspect-ratio: 16 / 10;
}

@media (min-width: 640px) {
  .hero-card-img {
    aspect-ratio: 4 / 3;
    border-radius: 18px;
  }
}

@media (min-width: 1024px) {
  .hero-card-img {
    aspect-ratio: 4 / 3;
    min-height: 280px;
    max-height: 340px;
    border-radius: 20px;
  }
}

.hero-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.hero-img-overlay {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  background: linear-gradient(to top, rgba(9, 9, 11, 0.95), rgba(9, 9, 11, 0.4) 65%, transparent);
  padding: 12px 14px;
  color: #ffffff;
}

@media (min-width: 1024px) {
  .hero-img-overlay {
    padding: 16px 20px;
  }
}

.overlay-tag {
  display: inline-block;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #34D399;
  margin-bottom: 2px;
}

.overlay-title {
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.3;
}

@media (min-width: 1024px) {
  .overlay-title {
    font-size: 15.5px;
  }
}

.overlay-desc {
  font-size: 11px;
  color: #D4D4D8;
  margin-top: 1px;
  line-height: 1.35;
}

/* ==========================================================================
   3. KATALOG PRODUK (TIGHT SPACING)
   ========================================================================== */
.section-katalog {
  max-width: 1140px;
  margin: 0 auto;
  padding: 18px 12px 20px;
}

@media (min-width: 640px) {
  .section-katalog {
    padding: 22px 18px 24px;
  }
}

@media (min-width: 1024px) {
  .section-katalog {
    padding: 22px 24px 24px;
  }
}

.katalog-header {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
}

@media (min-width: 640px) {
  .katalog-header {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
    margin-bottom: 18px;
  }
}

.section-subtag {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #059669;
}

.section-heading {
  font-size: 21px;
  font-weight: 800;
  color: #09090B;
  letter-spacing: -0.02em;
  margin-top: 2px;
}

@media (min-width: 640px) {
  .section-heading {
    font-size: 24px;
  }
}

@media (min-width: 1024px) {
  .section-heading {
    font-size: 26px;
    margin-top: 3px;
  }
}

.katalog-notice {
  font-size: 12px;
  color: #71717A;
  max-width: 400px;
  line-height: 1.45;
}

.products-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

@media (min-width: 640px) {
  .products-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .products-grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 18px;
  }
}

.product-card {
  background-color: #ffffff;
  border-radius: 16px;
  border: 1px solid rgba(228, 228, 231, 0.9);
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  transition: transform 180ms ease, box-shadow 180ms ease;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.product-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 18px -4px rgba(0, 0, 0, 0.08);
}

.product-thumb-wrap {
  position: relative;
  height: 150px;
  width: 100%;
  background-color: #F4F4F5;
  overflow: hidden;
}

@media (min-width: 1024px) {
  .product-thumb-wrap {
    height: 165px;
  }
}

.product-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 250ms ease;
}

.product-card:hover .product-img {
  transform: scale(1.04);
}

.product-badge {
  position: absolute;
  top: 9px;
  right: 9px;
  font-size: 10.5px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 9999px;
  backdrop-filter: blur(4px);
}

.badge-emerald {
  background-color: rgba(5, 150, 105, 0.95);
  color: #ffffff;
}

.badge-pink {
  background-color: rgba(219, 39, 119, 0.95);
  color: #ffffff;
}

.badge-rose {
  background-color: rgba(225, 29, 72, 0.95);
  color: #ffffff;
}

.product-info {
  padding: 12px 14px 4px;
}

.product-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 5px;
}

.product-title {
  font-size: 15px;
  font-weight: 700;
  color: #09090B;
}

@media (min-width: 1024px) {
  .product-title {
    font-size: 16px;
  }
}

.product-short-pill {
  font-size: 10.5px;
  font-weight: 800;
  padding: 2px 6px;
  border-radius: 5px;
}

.badge-emerald-light {
  background-color: #D1FAE5;
  color: #047857;
}

.badge-pink-light {
  background-color: #FCE7F3;
  color: #BE185D;
}

.badge-rose-light {
  background-color: #FFE4E6;
  color: #BE123C;
}

.product-desc {
  font-size: 12px;
  color: #71717A;
  line-height: 1.42;
}

.product-card-footer {
  padding: 10px 14px;
  margin-top: 8px;
  border-top: 1px solid #F4F4F5;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.product-footer-label {
  font-size: 11px;
  font-weight: 500;
  color: #A1A1AA;
}

.product-action-btn {
  font-size: 12px;
  font-weight: 700;
  color: #09090B;
  background: none;
  border: none;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: color 150ms ease;
  min-height: 32px;
}

.product-card:hover .product-action-btn {
  color: #059669;
}

.arrow-right {
  font-size: 12px;
  transition: transform 150ms ease;
}

.product-action-btn:hover .arrow-right {
  transform: translateX(2px);
}

/* ==========================================================================
   4. ALUR PEMESANAN (BENTO DARK TIGHT SPACING)
   ========================================================================== */
.section-alur {
  max-width: 1140px;
  margin: 0 auto;
  padding: 18px 12px;
}

@media (min-width: 640px) {
  .section-alur {
    padding: 22px 18px;
  }
}

@media (min-width: 1024px) {
  .section-alur {
    padding: 22px 24px;
  }
}

.bento-dark-box {
  background-color: #09090B;
  color: #ffffff;
  border-radius: 18px;
  padding: 18px 14px;
  box-shadow: 0 10px 24px -6px rgba(0, 0, 0, 0.2);
}

@media (min-width: 640px) {
  .bento-dark-box {
    padding: 22px 20px;
    border-radius: 20px;
  }
}

@media (min-width: 1024px) {
  .bento-dark-box {
    padding: 24px 26px;
    border-radius: 24px;
  }
}

.bento-intro {
  max-width: 500px;
  margin-bottom: 14px;
}

@media (min-width: 1024px) {
  .bento-intro {
    margin-bottom: 16px;
  }
}

.bento-subtag {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #34D399;
}

.bento-title {
  font-size: 21px;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin-top: 2px;
}

@media (min-width: 640px) {
  .bento-title {
    font-size: 24px;
  }
}

@media (min-width: 1024px) {
  .bento-title {
    font-size: 26px;
    margin-top: 3px;
  }
}

.bento-desc {
  font-size: 12px;
  color: #A1A1AA;
  margin-top: 4px;
  line-height: 1.42;
}

.steps-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

@media (min-width: 640px) {
  .steps-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
}

@media (min-width: 1024px) {
  .steps-grid {
    grid-template-columns: repeat(4, 1fr);
    gap: 14px;
  }
}

.step-card {
  background-color: #18181B;
  border: 1px solid rgba(63, 63, 70, 0.6);
  border-radius: 12px;
  padding: 14px 12px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: border-color 150ms ease;
}

@media (min-width: 1024px) {
  .step-card {
    border-radius: 14px;
    padding: 16px 16px;
  }
}

.step-card:hover {
  border-color: rgba(52, 211, 153, 0.4);
}

.step-num-pill {
  display: inline-block;
  font-family: monospace;
  font-size: 10px;
  font-weight: 700;
  color: #34D399;
  background-color: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.25);
  padding: 2px 6px;
  border-radius: 5px;
  margin-bottom: 8px;
}

.step-title {
  font-size: 14px;
  font-weight: 700;
  color: #ffffff;
  margin-bottom: 3px;
}

@media (min-width: 1024px) {
  .step-title {
    font-size: 15px;
  }
}

.step-desc {
  font-size: 11.5px;
  color: #A1A1AA;
  line-height: 1.42;
}

/* ==========================================================================
   5. OPERASIONAL & KEBIJAKAN (TIGHT SPACING)
   ========================================================================== */
.section-operasional {
  max-width: 1140px;
  margin: 0 auto;
  padding: 18px 12px;
}

@media (min-width: 640px) {
  .section-operasional {
    padding: 22px 18px;
  }
}

@media (min-width: 1024px) {
  .section-operasional {
    padding: 22px 24px;
  }
}

.operasional-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

@media (min-width: 768px) {
  .operasional-grid {
    grid-template-columns: 1fr 1fr;
    gap: 18px;
  }
}

.info-card {
  background-color: #ffffff;
  border-radius: 16px;
  border: 1px solid rgba(228, 228, 231, 0.9);
  padding: 16px 14px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

@media (min-width: 1024px) {
  .info-card {
    border-radius: 20px;
    padding: 20px 20px;
  }
}

.card-meta-tag {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #A1A1AA;
}

.card-title-lg {
  font-size: 17px;
  font-weight: 800;
  color: #09090B;
  margin-top: 2px;
  margin-bottom: 10px;
}

@media (min-width: 1024px) {
  .card-title-lg {
    font-size: 19px;
    margin-bottom: 12px;
  }
}

.info-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 11px;
  border-radius: 10px;
  background-color: #F8FAFC;
  border: 1px solid #F1F5F9;
}

.info-lbl {
  font-size: 12px;
  font-weight: 500;
  color: #64748B;
}

.block-lbl {
  display: block;
  margin-bottom: 2px;
}

.info-val-badge {
  font-size: 11.5px;
  font-weight: 700;
  color: #09090B;
  background-color: #ffffff;
  padding: 2px 8px;
  border-radius: 6px;
  border: 1px solid #E2E8F0;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

.info-val-bold {
  font-size: 12px;
  font-weight: 700;
  color: #09090B;
}

.info-block {
  padding: 8px 11px;
  border-radius: 10px;
  background-color: #F8FAFC;
  border: 1px solid #F1F5F9;
}

.info-val-text {
  font-size: 12px;
  font-weight: 600;
  color: #1E293B;
  line-height: 1.38;
}

/* SUBSIDI CARD */
.subsidi-card {
  background-color: rgba(255, 247, 237, 0.85);
  border-radius: 16px;
  border: 1px solid rgba(254, 215, 170, 0.9);
  padding: 16px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

@media (min-width: 1024px) {
  .subsidi-card {
    border-radius: 20px;
    padding: 20px 20px;
  }
}

.subsidi-pill {
  display: inline-flex;
  align-items: center;
  background-color: #FFEDD5;
  color: #9A3412;
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 9px;
  border-radius: 9999px;
  margin-bottom: 8px;
}

.subsidi-intro {
  font-size: 12px;
  color: #57534E;
  line-height: 1.42;
  margin-bottom: 10px;
}

.subsidi-points {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.subsidi-point {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  font-size: 12px;
  color: #44403C;
  line-height: 1.38;
}

.num-circle {
  width: 17px;
  height: 17px;
  border-radius: 9999px;
  background-color: #FED7AA;
  color: #9A3412;
  font-weight: 700;
  font-size: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}

/* ==========================================================================
   6. QUICK DEMO ACCESS BAR (TIGHT SPACING)
   ========================================================================== */
.section-quick-access {
  max-width: 1140px;
  margin: 0 auto;
  padding: 0 12px 18px;
}

@media (min-width: 640px) {
  .section-quick-access {
    padding: 0 18px 20px;
  }
}

@media (min-width: 1024px) {
  .section-quick-access {
    padding: 0 24px 22px;
  }
}

.quick-access-box {
  background-color: #ffffff;
  border: 1px dashed #CBD5E1;
  border-radius: 14px;
  padding: 12px 12px;
}

@media (min-width: 1024px) {
  .quick-access-box {
    border-radius: 16px;
    padding: 14px 18px;
  }
}

.quick-access-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.quick-access-title {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #475569;
}

.quick-access-hint {
  font-size: 10.5px;
  color: #94A3B8;
}

.quick-access-links {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.quick-pill-btn {
  background-color: #F1F5F9;
  border: 1px solid #E2E8F0;
  color: #1E293B;
  font-size: 11px;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 8px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: all 150ms ease;
  min-height: 32px;
}

.quick-pill-btn:hover {
  background-color: #059669;
  border-color: #059669;
  color: #ffffff;
}

.quick-pill-link {
  background-color: #ffffff;
  border: 1px solid #E2E8F0;
  color: #334155;
  font-size: 11px;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 8px;
  text-decoration: none;
  transition: all 150ms ease;
  min-height: 32px;
  display: inline-flex;
  align-items: center;
}

.quick-pill-link:hover {
  background-color: #F8FAFC;
  border-color: #059669;
  color: #059669;
}

.pill-role-icon {
  font-size: 10.5px;
}

/* ==========================================================================
   7. FOOTER
   ========================================================================== */
.landing-footer {
  border-top: 1px solid #E4E4E7;
  background-color: #ffffff;
  padding: 16px 12px;
  margin-top: 0;
}

@media (min-width: 768px) {
  .landing-footer {
    padding: 20px 24px;
  }
}

.footer-inner {
  max-width: 1140px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  color: #71717A;
}

@media (min-width: 640px) {
  .footer-inner {
    flex-direction: row;
  }
}

.footer-left {
  display: flex;
  flex-direction: column;
  gap: 3px;
  align-items: center;
  text-align: center;
}

@media (min-width: 640px) {
  .footer-left {
    align-items: flex-start;
    text-align: left;
  }
}

.footer-brand {
  font-weight: 700;
  color: #09090B;
}

.footer-legal {
  font-size: 11px;
  color: #A1A1AA;
}

.footer-right {
  display: flex;
  align-items: center;
  gap: 14px;
}

.footer-link {
  color: #71717A;
  text-decoration: none;
  transition: color 150ms ease;
}

.footer-link:hover {
  color: #059669;
}

/* ==========================================================================
   8. MODAL AUTH DIALOG (MODAL LOGIN & DEMO DRAWER)
   ========================================================================== */
.modal-backdrop-layer,
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  background-color: rgba(9, 9, 11, 0.65);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px;
}

.modal-dialog-box {
  background-color: #ffffff;
  border-radius: 18px;
  max-width: 390px;
  width: 100%;
  padding: 20px 16px;
  box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.25);
  border: 1px solid #E4E4E7;
  position: relative;
  animation: modalScale 160ms ease-out;
}

@media (min-width: 640px) {
  .modal-dialog-box {
    padding: 24px 22px;
    border-radius: 20px;
  }
}

@keyframes modalScale {
  from {
    opacity: 0;
    transform: scale(0.96) translateY(5px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.modal-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.modal-heading {
  font-size: 18px;
  font-weight: 800;
  color: #09090B;
  letter-spacing: -0.02em;
}

.btn-close-modal {
  width: 28px;
  height: 28px;
  border-radius: 9999px;
  background-color: #F4F4F5;
  color: #71717A;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  border: none;
  transition: all 150ms ease;
}

.btn-close-modal:hover {
  background-color: #E4E4E7;
  color: #09090B;
}

.modal-subtext {
  font-size: 12px;
  color: #71717A;
  margin-bottom: 14px;
  line-height: 1.35;
}

.modal-alert-error {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 9px 11px;
  border-radius: 9px;
  background-color: #FEF2F2;
  border: 1px solid #FCA5A5;
  color: #B91C1C;
  font-size: 11.5px;
  margin-bottom: 12px;
  line-height: 1.35;
}

.alert-icon {
  font-size: 13px;
  flex-shrink: 0;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form-control-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-label {
  font-size: 11.5px;
  font-weight: 700;
  color: #3F3F46;
}

.password-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.btn-toggle-eye {
  font-size: 11px;
  font-weight: 600;
  color: #059669;
  background: none;
  border: none;
  cursor: pointer;
}

.form-input {
  width: 100%;
  padding: 9px 12px;
  font-size: 13px;
  background-color: #F8FAFC;
  border-radius: 10px;
  border: 1px solid #E2E8F0;
  color: #0F172A;
  transition: all 150ms ease;
  box-sizing: border-box;
}

.form-input:focus {
  background-color: #ffffff;
  outline: none;
  border-color: #059669;
  box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.15);
}

.btn-submit-login {
  width: 100%;
  background-color: #09090B;
  color: #ffffff;
  font-weight: 600;
  padding: 10px;
  border-radius: 10px;
  font-size: 13px;
  border: none;
  cursor: pointer;
  transition: background-color 150ms ease;
  margin-top: 2px;
  min-height: 42px;
}

.btn-submit-login:hover:not(:disabled) {
  background-color: #059669;
}

.btn-submit-login:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.demo-login-drawer {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed #E4E4E7;
}

.demo-drawer-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 7px;
}

.demo-tag {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #71717A;
}

.demo-hint {
  font-size: 10px;
  color: #A1A1AA;
}

.demo-buttons-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.btn-demo-chip {
  background-color: #F4F4F5;
  border: 1px solid #E4E4E7;
  color: #27272A;
  font-size: 11px;
  font-weight: 600;
  padding: 7px 4px;
  border-radius: 8px;
  cursor: pointer;
  text-align: center;
  transition: all 150ms ease;
  min-height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-demo-chip:hover:not(:disabled) {
  background-color: #E4E4E7;
  color: #09090B;
}

.btn-demo-chip:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.demo-login-subnote {
  margin-top: 5px;
  font-size: 10px;
  text-align: center;
  color: #A1A1AA;
}

.modal-footer-nav {
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid #F4F4F5;
  text-align: center;
  font-size: 11px;
  color: #71717A;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.link-full-page {
  font-weight: 600;
  color: #27272A;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.link-full-page:hover {
  color: #059669;
}

.register-prompt {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.link-register {
  font-weight: 700;
  color: #059669;
  text-decoration: none;
}

.link-register:hover {
  text-decoration: underline;
}
</style>
`

const filePath = 'app/pages/index.vue'
let content = fs.readFileSync(filePath, 'utf8')

const styleIndex = content.indexOf('<style scoped>')
if (styleIndex === -1) {
  console.error('Could not find <style scoped>')
  process.exit(1)
}

const newContent = content.slice(0, styleIndex) + styleContent
fs.writeFileSync(filePath, newContent, 'utf8')
console.log('Successfully updated <style scoped> in app/pages/index.vue')
