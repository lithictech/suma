import RLink from "../components/RLink";
import config from "../config";
import { t } from "../localization";
import React from "react";
import Button from "react-bootstrap/Button";

export default function AddFundsLinkButton() {
  if (!config.featureAddFunds) {
    return null;
  }
  return (
    <Button
      variant="outline-success"
      href="/funding"
      as={RLink}
      size="sm"
      // Read as words, not as the capitals shown ("A-D-D"); see Funding.jsx.
      aria-label={t("payments.add_funds")}
    >
      {t("payments.add_funds")}
    </Button>
  );
}
