import api from "../api";
import foodHeaderImage from "../assets/images/onboarding-food.jpg";
import AddToHomescreen from "../components/AddToHomescreen";
import Alert from "../components/Alert";
import ExternalLink from "../components/ExternalLink";
import LayoutContainer from "../components/LayoutContainer";
import PageLoader from "../components/PageLoader";
import RLink from "../components/RLink";
import SeeAlsoAlert from "../components/SeeAlsoAlert";
import SumaImage from "../components/SumaImage";
import { dt, imageAltT, t } from "../localization";
import { dayjs } from "../modules/dayConfig";
import externalLinks from "../modules/externalLinks";
import readOnlyReason from "../modules/readOnlyReason";
import useAsyncFetch from "../shared/react/useAsyncFetch";
import useUser from "../state/useUser";
import clsx from "clsx";
import isEmpty from "lodash/isEmpty";
import React from "react";
import Button from "react-bootstrap/Button";
import Stack from "react-bootstrap/Stack";
import { Link } from "react-router-dom";

export default function Dashboard() {
  const {
    state: dashboard,
    loading: dashboardLoading,
    error: dashboardError,
  } = useAsyncFetch(api.dashboard, {
    default: {},
    pickData: true,
  });
  if (dashboardError) {
    return (
      <LayoutContainer top>
        <h2>{t("errors.something_went_wrong_title")}</h2>
        <p>{t("errors.unhandled_error")}</p>
      </LayoutContainer>
    );
  }
  return (
    <>
      {/* The page heading comes first so the section headings below nest under it. */}
      <h1 className="visually-hidden">{t("titles.dashboard")}</h1>
      <TopAlerts dashboard={dashboard} />
      <img
        src={foodHeaderImage}
        alt={imageAltT("local_food_stand")}
        className="thin-header-image"
      />
      <LayoutContainer gutters top>
        <div className="font-serif lead d-flex flex-column gap-3">
          <p className="mb-0">{t("dashboard.intro")}</p>
          <ExternalLink
            href={externalLinks.sumaIntroLink}
            className="text-dark fw-semibold a11y-target"
            style={{ alignSelf: "flex-end" }}
          >
            {t("dashboard.about_suma")}
          </ExternalLink>
        </div>
        <AddToHomescreen />
      </LayoutContainer>
      {dashboardLoading ? (
        <PageLoader buffered />
      ) : (
        <LayoutContainer gutters>
          {!isEmpty(dashboard.programs) && (
            <h2 className="visually-hidden">{t("dashboard.programs_heading")}</h2>
          )}
          <Stack gap="3">
            {dashboard.programs.map((program) => (
              <ProgramCard key={program.name} {...program} />
            ))}
          </Stack>
        </LayoutContainer>
      )}
    </>
  );
}

function TopAlerts({ dashboard }) {
  const { user, registrationSession } = useUser();
  const hasNotices = Boolean(
    registrationSession ||
      user.ongoingTrip ||
      readOnlyReason(user, "read_only_unverified") ||
      user.unclaimedOrdersCount > 0 ||
      !isEmpty(dashboard?.alerts)
  );
  return (
    <>
      {hasNotices && (
        <h2 className="visually-hidden">{t("dashboard.notices_heading")}</h2>
      )}
      {registrationSession && (
        <SeeAlsoAlert
          alertClass="blinking-alert mb-0"
          variant="success"
          label={t("dashboard.partner_signup_available", {
            organization: registrationSession.organizationName,
          })}
          iconClass="bi-person-raised-hand"
          show
          to="/partner-signup"
        />
      )}
      {user.ongoingTrip && (
        <Alert
          variant="danger"
          className="border-radius-0"
          // react-bootstrap's Alert drops role and aria-label while it uses its
          // default Fade transition. These notices never animate, so turn the
          // transition off and the region role and label reach the DOM.
          transition={false}
          role="region"
          aria-label={t("dashboard.check_ongoing_trip_button")}
        >
          <p>{t("dashboard.check_ongoing_trip")}</p>
          <div className="d-flex justify-content-end">
            <Link to="/mobility" className="btn btn-sm btn-danger px-3">
              {t("dashboard.check_ongoing_trip_button")}
              <i className="bi bi-box-arrow-in-right mx-1" aria-hidden="true"></i>
            </Link>
          </div>
        </Alert>
      )}
      {readOnlyReason(user, "read_only_unverified") && (
        <Alert
          variant="danger"
          className="border-radius-0 mb-0"
          transition={false}
          role="region"
          aria-label={t("dashboard.notice")}
        >
          {readOnlyReason(user, "read_only_unverified")}
        </Alert>
      )}
      {user.unclaimedOrdersCount > 0 && (
        <SeeAlsoAlert
          alertClass="blinking-alert mb-0"
          variant="success"
          label={t("dashboard.claim_orders")}
          iconClass="bi-bag-check-fill"
          show
          to="/unclaimed-orders"
        />
      )}
      {dashboard?.alerts?.map(({ localizationKey, localizationParams, variant }) => (
        <Alert
          key={localizationKey}
          variant={variant}
          className="blinking-alert mb-0 border-radius-0"
          transition={false}
          role="region"
          aria-label={t("dashboard.notice")}
        >
          {t(localizationKey, localizationParams)}
        </Alert>
      ))}
    </>
  );
}

function ProgramCard({ name, description, image, periodEnd, appLink, appLinkText }) {
  const ImageComp = appLink ? Link : "div";
  const titleId = React.useId();
  const titleClass = "fs-5 border border-2 border-dark rounded-2 bg-white py-2 px-3";
  const titlePositionClass = "position-absolute program-card-title";
  return (
    // An article named by its heading, so screen readers announce where each
    // program starts and ends and which one it is (1.3.1).
    <article
      aria-labelledby={titleId}
      className="position-relative bg-primary rounded-2 p-3 pt-5 mt-4 w-100"
    >
      {/* h3 since program cards are under the (visually hidden) 'Programs' h2. */}
      {appLink ? (
        // The link is the positioned box and the heading sits inside it. When the
        // heading was positioned instead, the link had no size of its own and its
        // focus ring was a zero-width line hidden behind the image (2.4.7, 2.4.11).
        <RLink
          to={appLink}
          className={clsx(titlePositionClass, "d-block text-decoration-none")}
          style={{ zIndex: 1 }}
        >
          <h3 id={titleId} className={clsx(titleClass, "mb-0")}>
            {name}
          </h3>
        </RLink>
      ) : (
        <h3
          id={titleId}
          className={clsx(titleClass, titlePositionClass)}
          style={{ zIndex: 1 }}
        >
          {name}
        </h3>
      )}
      <ImageComp
        to={appLink}
        className="flex-shrink-0 overflow-hidden position-relative"
        // The title above links to the same place, so hide this image-only link.
        aria-hidden={appLink ? "true" : undefined}
        tabIndex={appLink ? -1 : undefined}
      >
        <SumaImage
          image={image}
          w={500}
          height={200}
          params={{ crop: "entropy", resize: "fill" }}
          style={{ maxWidth: "100%", objectFit: "cover" }}
        />
      </ImageComp>
      <div className="mt-3 text-dark text-links-dark">{dt(description)}</div>
      {periodEnd && (
        <p className="mt-1 mb-0 small text-dark">
          {t("dashboard.program_ends", { date: dayjs(periodEnd).format("ll") })}
        </p>
      )}
      {appLink && (
        <Button
          as={RLink}
          href={appLink}
          state={{ fromIndex: true }}
          variant="outline-dark"
          className="h6 mb-0 mt-3"
          size="sm"
        >
          {appLinkText}{" "}
          <i className="bi bi-arrow-right-circle-fill ms-1" aria-hidden="true"></i>
        </Button>
      )}
    </article>
  );
}
