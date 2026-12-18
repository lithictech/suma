import api from "../api";
import useErrorSnackbar from "../hooks/useErrorSnackbar";
import FormControl from "@mui/material/FormControl";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import React from "react";

/**
 * Lets an admin change an order's fulfillment option, regardless of the
 * order's current order/fulfillment status.
 * @param {object} order The order model, as returned from the API.
 * @param {function(object): void} onUpdated Called with the updated order after a change.
 * @param {object=} sx
 */
export default function OrderFulfillmentOptionEditor({ order, onUpdated, sx }) {
  const { enqueueErrorSnackbar } = useErrorSnackbar();
  const [saving, setSaving] = React.useState(false);

  const current = order.checkout.fulfillmentOption;
  const options = order.availableFulfillmentOptions || [];

  const handleChange = (e) => {
    const fulfillmentOptionId = e.target.value;
    if (fulfillmentOptionId === current?.id) {
      return;
    }
    setSaving(true);
    api
      .updateCommerceOrderFulfillmentOption({ id: order.id, fulfillmentOptionId })
      .then((r) => onUpdated(r.data))
      .catch(enqueueErrorSnackbar)
      .finally(() => setSaving(false));
  };

  return (
    <FormControl size="small" sx={sx} disabled={saving}>
      <Select value={current?.id || ""} onChange={handleChange}>
        {!current && (
          <MenuItem value="">
            <em>None</em>
          </MenuItem>
        )}
        {options.map((option) => (
          <MenuItem key={option.id} value={option.id}>
            {option.description.en}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
