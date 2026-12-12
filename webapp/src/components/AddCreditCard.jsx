import api from "../api";
import FormButtons from "../components/FormButtons";
import FormControlGroup, { RequiredFieldsNote } from "../components/FormControlGroup";
import FormError from "../components/FormError";
import config from "../config";
import { t } from "../localization";
import keepDigits from "../modules/keepDigits";
import Payment from "../modules/payment";
import { extractErrorCode } from "../state/useError";
import useScreenLoader from "../state/useScreenLoader";
import useStripeErrorMessage from "../state/useStripeErrorMessage";
import NegativeBalanceAddInstrumentNotice from "./NegativeBalanceAddInstrumentNotice.jsx";
import get from "lodash/get";
import React from "react";
import Col from "react-bootstrap/Col";
import Form from "react-bootstrap/Form";
import Row from "react-bootstrap/Row";
import { useForm } from "react-hook-form";

export default function AddCreditCard({ onSuccess, error, setError }) {
  const {
    register,
    handleSubmit,
    clearErrors,
    setValue,
    formState: { errors },
  } = useForm({
    mode: "all",
  });

  const screenLoader = useScreenLoader();
  const errorRowRef = React.useRef(null);

  const [name, setName] = React.useState(config.devCardDetails.name || "");
  const [cardNumber, setCardNumber] = React.useState(config.devCardDetails.number || "");
  const [cardExpiry, setCardExpiry] = React.useState(config.devCardDetails.expiry || "");
  const [cardCvc, setCardCvc] = React.useState(config.devCardDetails.cvc || "");

  const cardInfo = React.useMemo(
    () => new Payment.CardInfo(cardNumber, cardExpiry, cardCvc),
    [cardNumber, cardExpiry, cardCvc]
  );

  const { localizeStripeError } = useStripeErrorMessage();

  const runSetter = React.useCallback(
    (name, set, value) => {
      setError("");
      clearErrors(name);
      setValue(name, value);
      set(value);
    },
    [clearErrors, setError, setValue]
  );

  const handleSubmitInner = React.useCallback(() => {
    const exp = keepDigits(cardExpiry);
    screenLoader.turnOn();
    setError("");
    const form = new FormData();
    form.set("card[name]", name);
    form.set("card[number]", cardNumber);
    form.set("card[exp_month]", exp[0] + exp[1]);
    form.set("card[exp_year]", exp[2] + exp[3]);
    form.set("card[cvc]", cardCvc);
    const body = new URLSearchParams(form).toString();
    api.axios
      .post("https://api.stripe.com/v1/tokens", body, {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Bearer ${config.stripePublicKey}`,
        },
      })
      .then((r) => onSuccess(r.data))
      .catch((e) => {
        screenLoader.turnOff();
        const errMsg =
          localizeStripeError(get(e, "response.data")) || extractErrorCode(e);
        setError(<span>{errMsg}</span>);
      });
  }, [
    cardCvc,
    cardExpiry,
    localizeStripeError,
    name,
    cardNumber,
    onSuccess,
    screenLoader,
    setError,
  ]);

  React.useEffect(() => {
    // Move focus to the error message when one appears (instead of blurring the input),
    // so keyboard and screen reader users land on the problem.
    if (error) {
      errorRowRef.current?.focus();
    }
  }, [error]);

  function handleCardNumberChange(e) {
    const value = Payment.handleDigitInputWithFormatting(e, { pci: cardInfo });
    runSetter(e.target.name, setCardNumber, value);
  }

  function handleCardExpiryChange(e) {
    const value = Payment.handleDigitInputWithFormatting(e, { pci: cardInfo });
    runSetter(e.target.name, setCardExpiry, value);
    // Do not move focus to the security code automatically: changing focus
    // while the user types is an unexpected change of context (WCAG 3.2.2).
  }

  function handleCardCvcChange(e) {
    let { name, value } = e.target;
    value = keepDigits(value);
    runSetter(name, setCardCvc, value);
  }

  return (
    <>
      <Form noValidate onSubmit={handleSubmit(handleSubmitInner)}>
        <RequiredFieldsNote />
        <Row className="mb-3">
          <FormControlGroup
            name="name"
            as={Col}
            required
            type="text"
            autoComplete="cc-name"
            autoCorrect="off"
            spellCheck="false"
            label={t("forms.name")}
            text={t("forms.card_name_help")}
            value={name}
            errors={errors}
            register={register}
            onChange={(e) => runSetter(e.target.name, setName, e.target.value)}
          />
        </Row>
        <Row className="mb-3">
          <FormControlGroup
            name="number"
            as={Col}
            required
            type="text"
            pattern="\d*"
            inputMode="numeric"
            autoComplete="cc-number"
            autoCorrect="off"
            spellCheck="false"
            label={t("forms.card_number")}
            text={t("forms.card_number_help")}
            value={Payment.formatCardNumber(cardInfo, { editing: true })}
            errors={errors}
            registerOptions={{
              validate: (number) =>
                !Payment.invalidCardNumberReason(cardInfo.change({ number })),
            }}
            errorKeys={{ validate: "forms.invalid_card_number" }}
            register={register}
            onChange={handleCardNumberChange}
          />
        </Row>
        <Row className="mb-3">
          <FormControlGroup
            name="expiry"
            as={Col}
            required
            type="text"
            pattern="\d*"
            inputMode="numeric"
            autoComplete="cc-exp"
            autoCorrect="off"
            spellCheck="false"
            label={t("forms.card_expiry")}
            text={t("forms.card_expiry_help")}
            value={Payment.formatCardExpiry(cardInfo, { editing: true })}
            errors={errors}
            register={register}
            registerOptions={{
              validate: {
                format: (expiry) =>
                  Payment.invalidCardExpiryReason(cardInfo.change({ expiry })) !==
                  Payment.Invalid.FORMAT,
                expired: (expiry) =>
                  Payment.invalidCardExpiryReason(cardInfo.change({ expiry })) !==
                  Payment.Invalid.EXPIRED,
              },
            }}
            errorKeys={{
              format: "forms.invalid_card_expiry",
              expired: "forms.invalid_card_expired",
            }}
            onChange={handleCardExpiryChange}
          />
          <FormControlGroup
            name="cvc"
            as={Col}
            required
            type="text"
            pattern="\d*"
            inputMode="numeric"
            autoComplete="cc-csc"
            autoCorrect="off"
            spellCheck="false"
            label={t("forms.card_cvc")}
            text={t("forms.card_cvc_help")}
            value={Payment.formatCardCvc(cardInfo, { editing: true })}
            errors={errors}
            register={register}
            registerOptions={{
              validate: (cvc) => !Payment.invalidCardCvcReason(cardInfo.change({ cvc })),
            }}
            errorKeys={{ validate: "forms.invalid_card_cvc" }}
            onChange={handleCardCvcChange}
          />
        </Row>
        <FormError ref={errorRowRef} tabIndex={-1} error={error} />
        <NegativeBalanceAddInstrumentNotice />
        <FormButtons
          className="mb-3"
          variant="outline-primary"
          back
          primaryProps={{
            children: t("forms.continue"),
          }}
        />
      </Form>
    </>
  );
}
