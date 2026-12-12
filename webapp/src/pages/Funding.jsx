import api from "../api";
import BackBreadcrumb from "../components/BackBreadcrumb.jsx";
import DropdownItem from "../components/DropdownItem";
import FormButtons from "../components/FormButtons";
import FormError from "../components/FormError";
import ModalHeader from "../components/ModalHeader";
import PageHeading from "../components/PageHeading.jsx";
import RLink from "../components/RLink";
import config from "../config";
import { t } from "../localization";
import { dayjs } from "../modules/dayConfig.js";
import { scaleMoney } from "../shared/money.js";
import useToggle from "../shared/react/useToggle";
import useBackendGlobals from "../state/useBackendGlobals";
import { extractErrorCode, useError } from "../state/useError";
import useScreenLoader from "../state/useScreenLoader";
import useUser from "../state/useUser";
import styles from "./Funding.module.css";
import clsx from "clsx";
import filter from "lodash/filter";
import React from "react";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Dropdown from "react-bootstrap/Dropdown";
import Modal from "react-bootstrap/Modal";

export default function Funding() {
  const { user } = useUser();
  const { isPaymentMethodSupported } = useBackendGlobals();
  return (
    <>
      <BackBreadcrumb back />
      <PageHeading>{t("payments.payment_title")}</PageHeading>
      <p>{t("payments.payment_intro.intro")}</p>
      <p>{t("payments.payment_intro.privacy_statement")}</p>
      <ChargeableCashBalance />
      {isPaymentMethodSupported("bank_account") && (
        <BankAccountsCard instruments={user.paymentInstruments} />
      )}
      {isPaymentMethodSupported("card") && (
        <CardsCard instruments={user.paymentInstruments} />
      )}
      <AdditionalSourcesCard />
    </>
  );
}

function ChargeableCashBalance() {
  const { user, setUser } = useUser();
  const [error, setError] = useError();
  const screenLoader = useScreenLoader();
  const showConfirm = useToggle(false);
  const confirmTitleId = React.useId();

  if (!user.chargeableCashBalance) {
    return null;
  }

  function handleClick(e) {
    e.preventDefault();
    setError(null);
    // Money moves here, so ask for an explicit confirmation first (3.3.4).
    showConfirm.turnOn();
  }

  function submitPayment(e) {
    e.preventDefault();
    showConfirm.turnOff();
    screenLoader.turnOn();
    api
      .chargeLedgerBalance()
      .then((r) => setUser(r.data))
      .catch((e) => setError(extractErrorCode(e)))
      .finally(screenLoader.turnOff);
  }

  const balance = scaleMoney(user.chargeableCashBalance, -1);

  return (
    <Card className={styles["balance-warning"]}>
      <Card.Body className="d-flex flex-column gap-4">
        <div>{t("payments.negative_balance_warning", { amount: balance })}</div>
        <FormError error={error} noMargin />
        <Button variant="danger" className="align-self-center" onClick={handleClick}>
          {t("payments.negative_balance_action", { amount: balance })}
        </Button>
      </Card.Body>
      <Modal
        show={showConfirm.isOn}
        onHide={showConfirm.turnOff}
        centered
        aria-labelledby={confirmTitleId}
      >
        <ModalHeader closeButton>
          <Modal.Title id={confirmTitleId} as="h5">
            {t("payments.confirm_pay_title", { amount: balance })}
          </Modal.Title>
        </ModalHeader>
        <Modal.Body>
          <p>{t("payments.confirm_pay_body", { amount: balance })}</p>
          <FormButtons
            variant="danger"
            primaryProps={{
              children: t("payments.negative_balance_action", { amount: balance }),
              onClick: submitPayment,
            }}
            secondaryProps={{
              children: t("common.cancel"),
              onClick: showConfirm.turnOff,
            }}
          />
        </Modal.Body>
      </Modal>
    </Card>
  );
}

function BankAccountsCard({ instruments }) {
  const bankAccounts = filter(instruments, { paymentMethodType: "bank_account" });
  return (
    <PaymentsCard header={t("payments.bank_accounts")}>
      {bankAccounts.length === 0 ? (
        <>
          <Card.Text>{t("payments.no_bank_accounts_warning")}</Card.Text>
          <Button variant="outline-primary" href="/link-bank-account" as={RLink}>
            {t("payments.link_bank_account")}
          </Button>
        </>
      ) : (
        <>
          {bankAccounts.map((ba) => (
            <InstrumentLine key={ba.id} instrument={ba} />
          ))}
          <hr className="my-4" aria-hidden="true" />
          <Button variant="outline-primary" href="/link-bank-account" as={RLink}>
            {t("payments.link_another_bank_account")}
          </Button>
        </>
      )}
    </PaymentsCard>
  );
}

function InstrumentLine({ instrument }) {
  const showDelete = useToggle(false);
  return (
    <Card className="text-start mb-3 funding-card-border-radius shadow-sm">
      <Card.Body className="d-flex justify-content-between align-items-center">
        <div>
          <Card.Title className="mb-1" as="h6">
            {instrument.paymentMethodType === "card" ? (
              <img
                className="me-2"
                width="28px"
                src={`${instrument.institution.logoSrc}`}
                alt=""
              />
            ) : (
              <i className="bi bi-bank2 me-2" aria-hidden="true"></i>
            )}
            {instrument.name}
          </Card.Title>
          <Card.Subtitle className="mt-2">
            {instrument.expiresAt &&
              (instrument.status === "expired" ? (
                <span className="text-danger">
                  {t("payments.payment_account_expired")}{" "}
                  {dayjs(instrument.expiresAt).format("MM/YY")}
                </span>
              ) : (
                <span className="text-muted">
                  {t("payments.payment_account_expires")}{" "}
                  {dayjs(instrument.expiresAt).format("MM/YY")}
                </span>
              ))}
            {instrument.paymentMethodType === "bank_account" && (
              <span className="text-muted">
                {instrument.institution.name} x-{instrument.last4}
              </span>
            )}
          </Card.Subtitle>
        </div>
        <div className="ms-auto text-end">
          {instrument.usableForFunding && config.featureAddFunds ? (
            <Button
              variant="success"
              size="sm"
              className="mb-2 funding-card-border-radius text-nowrap"
              href={`/add-funds?id=${instrument.id}&paymentMethodType=${instrument.paymentMethodType}`}
              as={RLink}
            >
              <i className="bi bi-plus-circle" aria-hidden="true"></i>{" "}
              {t("payments.funds")}
            </Button>
          ) : (
            // An invisible spacer that keeps the row the height it has with the funds
            // button. It was a disabled button, which assistive technology saw as a
            // button with no name (4.1.2); a span styled the same way is not exposed.
            <span
              aria-hidden="true"
              className="btn btn-outline-secondary btn-sm mb-2 funding-card-border-radius text-nowrap opacity-0 pe-none"
            >
              &nbsp;
            </span>
          )}
          <div>
            <InstrumentStatus instrument={instrument} />
            <DeleteInstrument
              instrument={instrument}
              apiMethod={
                instrument.paymentMethodType === "card"
                  ? api.deleteCard
                  : api.deleteBankAccount
              }
              showDelete={showDelete}
            />
          </div>
        </div>
      </Card.Body>
    </Card>
  );
}

function InstrumentStatus({ instrument }) {
  let icon, color, locKey;
  if (instrument.status === "ok") {
    icon = "bi-check2-circle";
    color = "text-success";
    locKey = "payments.payment_account_verified";
  } else if (instrument.status === "unverified") {
    icon = "bi-stopwatch";
    // Not text-warning: that yellow is 1.63:1 on the white card (1.4.3).
    color = "funding-status-pending";
    locKey = "payments.payment_account_pending";
  } else {
    return;
  }
  return (
    <small className={color}>
      <i className={clsx("bi", icon)} aria-hidden="true"></i>
      <i>&nbsp;{t(locKey)}</i>
    </small>
  );
}

function DeleteInstrument({ instrument, apiMethod, showDelete }) {
  const toggleRef = React.useRef(null);
  return (
    <>
      <Dropdown as="span">
        <Dropdown.Toggle
          ref={toggleRef}
          variant="link"
          className="p-0 ms-2 text-muted a11y-target-min"
          size="sm"
          aria-label={t("payments.account_options")}
        >
          <i className="bi bi-gear-fill" aria-hidden="true"></i>
        </Dropdown.Toggle>
        <Dropdown.Menu align="end">
          <DropdownItem className="text-danger" onClick={showDelete.turnOn}>
            {t("payments.unlink_account")}
          </DropdownItem>
        </Dropdown.Menu>
      </Dropdown>
      <DeleteInstrumentModal
        instrument={instrument}
        apiMethod={apiMethod}
        toggle={showDelete}
        // The menu item that opened the dialog is gone once the menu closes, so
        // focus would be lost when the dialog closes. Send it to the options button.
        onExited={() => toggleRef.current?.focus()}
      />
    </>
  );
}

function DeleteInstrumentModal({ instrument, apiMethod, toggle, onExited }) {
  const { user, setUser } = useUser();
  const [error, setError] = useError();
  const screenLoader = useScreenLoader();
  const titleId = React.useId();

  function submitDelete(e) {
    screenLoader.turnOn();
    e.preventDefault();
    apiMethod({ id: instrument.id })
      .then((r) => setUser({ ...user, paymentInstruments: r.data.allPaymentInstruments }))
      .catch((e) => setError(extractErrorCode(e)))
      .finally(screenLoader.turnOff);
  }

  return (
    <Modal
      show={toggle.isOn}
      onHide={toggle.turnOff}
      onExited={onExited}
      centered
      aria-labelledby={titleId}
    >
      <ModalHeader closeButton>
        <Modal.Title id={titleId} as="h5">
          {t("payments.unlink_account")}
        </Modal.Title>
      </ModalHeader>
      <Modal.Body>
        <p>{t("payments.unlink_account_question")}</p>
        <p>
          <strong>{t("payments.unlink_account_question_subtitle")}</strong>
        </p>
        <FormError error={error} />
        <FormButtons
          variant="danger"
          primaryProps={{
            children: t("payments.unlink"),
            onClick: submitDelete,
          }}
          secondaryProps={{
            children: t("common.cancel"),
            onClick: toggle.turnOff,
          }}
        />
      </Modal.Body>
    </Modal>
  );
}

function CardsCard({ instruments }) {
  const cards = filter(instruments, { paymentMethodType: "card" });
  return (
    <PaymentsCard header={t("payments.cards")}>
      {cards.length === 0 ? (
        <>
          <Card.Text>{t("payments.no_cards_warning")}</Card.Text>
          <Button
            variant="outline-primary"
            href="/add-card"
            as={RLink}
            // Buttons are shown in capitals through CSS, and VoiceOver spells short
            // capitalised words like ADD letter by letter. The name is the same text
            // without the capitals, so it is read as words.
            aria-label={t("payments.add_card")}
          >
            {t("payments.add_card")}
          </Button>
        </>
      ) : (
        <>
          {cards.map((c) => (
            <InstrumentLine key={c.id} instrument={c} />
          ))}
          <hr className="my-4" aria-hidden="true" />
          <Button
            variant="outline-primary"
            href="/add-card"
            as={RLink}
            aria-label={t("payments.add_another_card")}
          >
            {t("payments.add_another_card")}
          </Button>
        </>
      )}
    </PaymentsCard>
  );
}

function AdditionalSourcesCard() {
  return (
    <PaymentsCard header={t("payments.payment_other_sources")}>
      <Card.Text>{t("payments.payment_support_coming")}</Card.Text>
    </PaymentsCard>
  );
}

function PaymentsCard({ header, children }) {
  return (
    <Card className="text-center mt-3">
      <Card.Header>
        <h2 className="h5 mb-0">{header}</h2>
      </Card.Header>
      <Card.Body>{children}</Card.Body>
    </Card>
  );
}
