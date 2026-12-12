import sumaLogo from "../assets/images/suma-logo-plain-128.png";
import { imageAltT, t } from "../localization";
import useI18n from "../localization/useI18n";
import { getReadingComfort, setReadingComfort } from "../modules/readingComfort";
import signOut from "../modules/signOut";
import useBackendGlobals from "../state/useBackendGlobals";
import useGlobalViewState from "../state/useGlobalViewState";
import useOnlineStatus from "../state/useOnlineStatus";
import useUser from "../state/useUser";
import ExternalLink from "./ExternalLink";
import RLink from "./RLink";
import clsx from "clsx";
import React from "react";
import Button from "react-bootstrap/Button";
import ButtonGroup from "react-bootstrap/ButtonGroup";
import Container from "react-bootstrap/Container";
import Form from "react-bootstrap/Form";
import Navbar from "react-bootstrap/Navbar";
import { Link, useLocation } from "react-router-dom";

export default function TopNav() {
  const { isOnline } = useOnlineStatus();
  const { user, userAuthed } = useUser();
  const { setTopNav } = useGlobalViewState();
  const [expanded, setExpanded] = React.useState(false);
  return (
    <Navbar
      ref={setTopNav}
      aria-label={t("nav.main")}
      // When the menu is open it can be taller than the screen, so it scrolls
      // (see .navbar-menu-open) rather than leaving items out of reach.
      className={clsx("pt-1 pb-0", expanded && "navbar-menu-open")}
      bg={user?.adminMember ? "danger" : "primary"}
      expand={false}
      // Dark text on the gold bar (9.29:1); keep light text on the red admin bar.
      variant={user?.adminMember ? "dark" : "light"}
      sticky="top"
      expanded={expanded}
      onToggle={() => setExpanded(!expanded)}
    >
      <Container className="navbar-container">
        <Navbar.Brand
          href="/dashboard"
          className="me-auto d-flex align-items-center"
          as={RLink}
          aria-label={t("nav.brand_link", { appName: t("common.app_name") })}
        >
          <img
            alt={imageAltT("suma_logo")}
            src={sumaLogo}
            width="50"
            className="d-inline-block align-top me-2"
          />{" "}
          <p className="brand-text">{t("common.app_name")}</p>
        </Navbar.Brand>
        <div
          role="status"
          aria-hidden={isOnline}
          className={clsx(
            "offline-status fs-4 ms-2 ms-auto",
            isOnline ? "opacity-0" : "offline-status-fadein"
          )}
        >
          <i className="bi bi-wifi-off text-white" aria-hidden="true"></i>
          <span className="visually-hidden">{t("common.offline")}</span>
        </div>

        <Navbar.Toggle
          className={clsx(expanded && "expanded")}
          label={expanded ? t("nav.close_navigation") : t("nav.toggle_navigation")}
          aria-expanded={expanded}
          aria-controls={MENU_ID}
        >
          <div className="navbar-toggler-icon-bar" />
          <div className="navbar-toggler-icon-bar" />
          <div className="navbar-toggler-icon-bar" />
        </Navbar.Toggle>
      </Container>
      <Navbar.Collapse id={MENU_ID} className="navbar-collapse nav-collapse">
        <Container className="mb-3">
          <div className="d-flex justify-content-end mt-2">
            <div className="d-flex flex-column">
              {user?.adminMember && (
                <Button
                  variant="danger"
                  className="mt-2"
                  href={`/admin/member/${user.id}`}
                >
                  Impersonating:
                  <br />
                  {user.name || user.phone}
                </Button>
              )}
              {userAuthed ? (
                <AuthedUserButtons
                  user={user}
                  className="mt-3"
                  onCollapse={() => setExpanded(false)}
                />
              ) : (
                <LanguageButtons className="mt-3" />
              )}
              <ReadingComfortSwitch className="mt-3" />
              <NavFooter className="mt-4" />
            </div>
          </div>
        </Container>
      </Navbar.Collapse>
    </Navbar>
  );
}

const MENU_ID = "nav-menu";

const LANGUAGE_LABEL_KEYS = { en: "common.in_english", es: "common.in_spanish" };

function LanguageButtons({ className }) {
  const { supportedLocales } = useBackendGlobals();
  const { currentLanguage, changeLanguage } = useI18n();
  if (!supportedLocales.items) {
    return null;
  }
  return (
    <>
      <h2 id="nav-language-heading" className="visually-hidden">
        {t("nav.language_heading")}
      </h2>
      <ButtonGroup
        vertical
        className={clsx("nav-lang-btn-group", className)}
        aria-labelledby="nav-language-heading"
      >
        {supportedLocales.items.map(({ code, native }) => (
          <Button
            key={code}
            variant="outline-primary"
            className={clsx(currentLanguage === code && "active-outline-button")}
            onClick={() => changeLanguage(code)}
            lang={code}
            // Same name as the language link on the public pages ("En Español"),
            // so the control is identified consistently (WCAG 3.2.4).
            aria-label={LANGUAGE_LABEL_KEYS[code] ? t(LANGUAGE_LABEL_KEYS[code]) : native}
            aria-pressed={currentLanguage === code}
          >
            {native}
          </Button>
        ))}
      </ButtonGroup>
    </>
  );
}

/**
 * Let the member choose more spacing between lines and paragraphs
 * (WCAG 1.4.8 Visual Presentation). See modules/readingComfort.
 */
function ReadingComfortSwitch({ className }) {
  const [checked, setChecked] = React.useState(getReadingComfort);
  function handleChange(e) {
    setReadingComfort(e.target.checked);
    setChecked(e.target.checked);
  }
  return (
    // Limit the width so the long label wraps, rather than widening the menu.
    <div className={className} style={{ maxWidth: 240 }}>
      <h2 className="visually-hidden">{t("nav.display_heading")}</h2>
      <Form.Check
        type="switch"
        id="nav-reading-comfort"
        className="text-dark"
        label={t("common.reading_comfort")}
        checked={checked}
        onChange={handleChange}
      />
    </div>
  );
}

function AuthedUserButtons({ className, user, onCollapse }) {
  return (
    <>
      <h2 id="nav-menu-heading" className="visually-hidden">
        {t("nav.menu_heading")}
      </h2>
      {/* A real list, so screen readers say how many items the menu has (1.3.1).
      role="list" keeps that in Safari, which drops it for unstyled lists. */}
      <ul
        role="list"
        aria-labelledby="nav-menu-heading"
        className="list-unstyled d-flex flex-column mb-0"
      >
        <NavLinkButton
          href="/dashboard"
          icon="house-door-fill"
          label={t("titles.dashboard")}
          className={className}
          onNoChangeClick={onCollapse}
        />
        {user.showPrivateAccounts && (
          <NavLinkButton
            href="/private-accounts"
            icon="incognito"
            label={t("titles.private_accounts")}
            onNoChangeClick={onCollapse}
          />
        )}
        <NavLinkButton
          href="/funding"
          icon="wallet-fill"
          label={t("payments.payment_methods")}
          onNoChangeClick={onCollapse}
        />
        <NavLinkButton
          href="/ledgers"
          icon="clock-history"
          label={t("payments.ledger_transactions")}
          onNoChangeClick={onCollapse}
        />
        <NavLinkButton
          href="/order-history"
          icon="cart4"
          label={t("titles.order_history")}
          onNoChangeClick={onCollapse}
        />
        <NavLinkButton
          href="/trips"
          icon="scooter"
          label={t("titles.trips")}
          onNoChangeClick={onCollapse}
        />
        <NavLinkButton
          href="/preferences"
          icon="gear-fill"
          label={t("titles.preferences")}
          onNoChangeClick={onCollapse}
        />
        <li className="d-flex flex-column">
          <Button
            onClick={signOut}
            variant="outline-danger"
            className="nav-menu-button text-start mt-2"
          >
            <i className="bi bi-box-arrow-right me-2" aria-hidden="true"></i>
            {t("common.logout")}
          </Button>
        </li>
      </ul>
      <LanguageButtons className="mt-3" />
    </>
  );
}

function NavLinkButton({ href, className, icon, label, onNoChangeClick }) {
  const location = useLocation();
  const isAtHref = href === location.pathname;
  function handleClick(e) {
    if (isAtHref) {
      e.preventDefault();
      onNoChangeClick();
    }
  }
  const hereIcon = isAtHref ? (
    <i className="bi bi-caret-right-fill me-2" aria-hidden="true"></i>
  ) : (
    <i className="bi bi-caret-right me-2" aria-hidden="true"></i>
  );
  return (
    <li className="d-flex flex-column">
      <Button
        href={href}
        variant="outline-primary"
        className={clsx(
          "nav-menu-button text-start d-flex align-items-center",
          className
        )}
        as={RLink}
        onClick={handleClick}
        aria-current={isAtHref ? "page" : undefined}
      >
        {hereIcon}
        <i
          className={`me-2 bi bi-${icon}`}
          style={{ fontSize: "120%" }}
          aria-hidden="true"
        ></i>
        {label}
      </Button>
    </li>
  );
}

function NavFooter({ className }) {
  const rowCls = "mb-1 text-center";
  const linkCls = "text-decoration-none";
  const iconStyle = { fontSize: "140%" };
  return (
    <>
      <h2 className="visually-hidden">{t("nav.footer_heading")}</h2>
      <div className={clsx("d-flex flex-column", className)}>
        <div className={clsx("text-dark", rowCls)}>
          &copy; {new Date().getFullYear()} mysuma.org
        </div>
        <div className="d-flex flex-row justify-content-center">
          <ExternalLink
            href="https://www.instagram.com/mysuma/"
            aria-label="Instagram"
            noIcon
            // The gap is a margin on the link, not the icon, so each 44px hit area
            // is centred on its icon and the two do not overlap (2.5.5).
            className="a11y-target me-4"
          >
            <i className="bi bi-instagram" style={iconStyle} aria-hidden="true"></i>
          </ExternalLink>
          <ExternalLink
            href="https://www.linkedin.com/company/mysuma/"
            aria-label="LinkedIn"
            noIcon
            className="a11y-target"
          >
            <i className="bi bi-linkedin" style={iconStyle} aria-hidden="true"></i>
          </ExternalLink>
        </div>
      </div>
      <div className={rowCls}>
        <FooterLink to="/terms-of-use" className={linkCls}>
          {t("common.terms_of_use")}
        </FooterLink>
      </div>
      <div className={rowCls}>
        <FooterLink to="/privacy-policy" className={linkCls}>
          {t("common.privacy_policy")}
        </FooterLink>
      </div>
      <div className={rowCls}>
        <FooterLink to="/glossary" className={linkCls}>
          {t("glossary.title")}
        </FooterLink>
      </div>
      <div className={rowCls}>
        <FooterLink to="/sitemap" className={linkCls}>
          {t("sitemap.title")}
        </FooterLink>
      </div>
      <div className={rowCls}>
        <a href="mailto:info@mysuma.org" className={linkCls}>
          {t("common.contact_us")}
        </a>
      </div>
    </>
  );
}

function FooterLink({ to, ...rest }) {
  const location = useLocation();
  return (
    <Link
      to={to}
      aria-current={location.pathname === to ? "page" : undefined}
      {...rest}
    />
  );
}
