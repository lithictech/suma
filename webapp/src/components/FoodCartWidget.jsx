import api from "../api";
import addIcon from "../assets/images/food-widget-add.svg";
import subtractIcon from "../assets/images/food-widget-subtract.svg";
import xIcon from "../assets/images/ui-x-thick.svg";
import { dt, t } from "../localization";
import useErrorToast from "../state/useErrorToast";
import useOffering from "../state/useOffering";
import DropdownItem from "./DropdownItem";
import SoldOutText from "./SoldOutText";
import clsx from "clsx";
import find from "lodash/find";
import noop from "lodash/noop";
import times from "lodash/times";
import React from "react";
import Button from "react-bootstrap/Button";
import ButtonGroup from "react-bootstrap/ButtonGroup";
import Dropdown from "react-bootstrap/Dropdown";

export default function FoodCartWidget({ product, size, onQuantityChange }) {
  size = size || "sm";
  const btnClasses = sizeClasses[size];
  const { offering, cart, setOfferingFromResponse } = useOffering();
  const { showErrorToast } = useErrorToast();
  // Name controls with the product, so on a list of products each button says
  // which product it changes (not just "Add to cart").
  const name = dt(product.name);
  const [announcement, setAnnouncement] = React.useState("");

  const changeAbortController = React.useRef(new AbortController());
  const [quantity, setQuantity] = React.useState(() => {
    const item = find(cart.items, ({ productId }) => productId === product.productId);
    return item?.quantity || 0;
  });
  const handleQuantityChange = (q) => {
    if (q === quantity) {
      return;
    }
    changeAbortController.current?.abort();
    const thisAbortCtrl = new AbortController();
    changeAbortController.current = thisAbortCtrl;
    api
      .putCartItem({
        offeringId: offering.id,
        productId: product.productId,
        quantity: q,
        timestamp: Date.now(),
      })
      .then(api.pickData)
      .then((data) => {
        if (thisAbortCtrl.signal.aborted) {
          return;
        }
        setOfferingFromResponse(data);
        setQuantity(q);
        setAnnouncement(t("food.quantity_named", { quantity: q, name }));
        if (onQuantityChange) {
          onQuantityChange(q);
        }
      })
      .catch((e) => showErrorToast(e, { extract: true }));
  };

  if (product.outOfStock) {
    return (
      <>
        <ButtonGroup aria-label={name} className="shadow">
          <Button
            variant="secondary"
            className={clsx(
              btnClasses,
              size === "sm" && "p-1",
              size === "lg" && "p-2",
              // One line where it fits; wraps on very narrow screens (1.4.10).
              "food-cart-widget-btn"
            )}
            disabled={quantity === 0}
            onClick={quantity > 0 ? () => handleQuantityChange(0) : noop}
          >
            <span className="text-capitalize fs-5 align-middle mx-1">
              <SoldOutText cart={cart} product={product} />
            </span>
            {quantity > 0 && (
              <img
                src={xIcon}
                alt={t("food.remove_from_cart_named", { name })}
                width="20px"
                className="ms-1"
              />
            )}
          </Button>
        </ButtonGroup>
        <QuantityStatus announcement={announcement} />
      </>
    );
  }

  const maxQuantity = Math.min(MAX_DISPLAYABLE_QUANTITY, product.maxQuantity);
  return (
    <>
      <ButtonGroup aria-label={name} className="shadow">
        {quantity > 0 && (
          <>
            <Button
              onClick={() => handleQuantityChange(quantity - 1)}
              className={btnClasses}
              // Same text as the name, so screen readers do not read it a second
              // time as a description.
              title={t("food.remove_from_cart_named", { name })}
            >
              <img
                src={subtractIcon}
                alt={t("food.remove_from_cart_named", { name })}
                width="32px"
              />
            </Button>
            <Dropdown
              as={ButtonGroup}
              title={"" + quantity}
              onSelect={(quantity) => handleQuantityChange(Number(quantity))}
            >
              <>
                <Dropdown.Toggle
                  className="py-0 px-2"
                  style={{ width: 60 }}
                  aria-label={t("food.quantity_named", { quantity, name })}
                >
                  {quantity}
                </Dropdown.Toggle>
                <Dropdown.Menu className="food-widget-dropdown-menu" renderOnMount={true}>
                  <DropdownQuantities
                    maxQuantity={maxQuantity}
                    selectedQuantity={quantity}
                  />
                </Dropdown.Menu>
              </>
            </Dropdown>
          </>
        )}
        <Button
          onClick={() => handleQuantityChange(quantity + 1)}
          className={btnClasses}
          disabled={quantity === maxQuantity}
          title={t("food.add_to_cart_named", { name })}
        >
          <img src={addIcon} alt={t("food.add_to_cart_named", { name })} width="32px" />
          {size === "lg" && quantity === 0 && (
            <span
              className="text-capitalize fs-5 align-middle ms-1 pe-2"
              // Image always has alt text, do not have screen readers read it twice
              aria-hidden="true"
            >
              {t("food.add_to_cart")}
            </span>
          )}
        </Button>
      </ButtonGroup>
      <QuantityStatus announcement={announcement} />
    </>
  );
}

/**
 * Announces the new quantity after it changes. Kept outside the ButtonGroup
 * so it does not affect the group's first/last button styling.
 */
const QuantityStatus = ({ announcement }) => (
  <span role="status" className="visually-hidden">
    {announcement}
  </span>
);

const DropdownQuantities = ({ maxQuantity, selectedQuantity }) => {
  return times(maxQuantity + 1).map((_, i) => (
    <DropdownItem
      key={i}
      eventKey={i}
      className={clsx(i === selectedQuantity && "active")}
    >
      {i}
    </DropdownItem>
  ));
};

const sizeClasses = {
  lg: "m-0 p-2 food-cart-widget-btn",
  sm: "lh-1 m-0 p-0",
};

const MAX_DISPLAYABLE_QUANTITY = 15;
