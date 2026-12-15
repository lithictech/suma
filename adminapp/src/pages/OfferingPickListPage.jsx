import api from "../api";
import AdminLink from "../components/AdminLink";
import Link from "../components/Link";
import SimpleTable from "../components/SimpleTable";
import useErrorSnackbar from "../hooks/useErrorSnackbar";
import useAsyncFetch from "../shared/react/useAsyncFetch";
import useClientsideSearchParams from "../shared/react/useClientsideSearchParams";
import "./OfferingPickListPage.css";
import DownloadIcon from "@mui/icons-material/Download";
import {
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import IconButton from "@mui/material/IconButton";
import isEmpty from "lodash/isEmpty";
import keyBy from "lodash/keyBy";
import map from "lodash/map";
import sortBy from "lodash/sortBy";
import uniqBy from "lodash/uniqBy";
import React from "react";
import { useParams } from "react-router-dom";

/**
 * Returns offering pick pack list of an offerings products and fulfillment
 * options. The first table renders each product and their quantity, aka the
 * 'pick' list. The second table renders the quantity for each unique product
 * and fulfillment option, aka the 'pack' list. The last table shows all orders
 * information including their fulfillment status.
 * @returns {JSX.Element}
 */
export default function OfferingPickListPage() {
  const { enqueueErrorSnackbar } = useErrorSnackbar();
  let { id } = useParams();
  id = Number(id);
  const getCommerceOfferingPickList = React.useCallback(() => {
    return api.getCommerceOfferingPickList({ id }).catch((e) => enqueueErrorSnackbar(e));
  }, [id, enqueueErrorSnackbar]);
  const { state: picklist } = useAsyncFetch(getCommerceOfferingPickList, {
    default: { orderItems: [] },
    pickData: true,
  });
  const { searchParams, setSearchParam } = useClientsideSearchParams();
  const selectedProduct = searchParams.get("product") || "";
  const selectedFulfillment = searchParams.get("fulfillment") || "";
  const productChoices = picklist.orderItems.map((oi) => ({
    label: oi.offeringProduct.product.name,
    value: oi.offeringProduct.product.id,
  }));
  let fulfillmentChoices = picklist.orderItems
    .filter((oi) => oi.fulfillmentOption)
    .map((oi) => ({
      label: oi.fulfillmentOption.description,
      value: oi.fulfillmentOption.id,
    }));
  function selectFilterMenuItems(allChoices, isFulfillment) {
    const ch = sortBy(uniqBy(allChoices, "value"), "label");
    const withEmpty = [{ label: "All", value: null }];
    const noProductFulfillment = picklist.orderItems.some((oi) => !oi.fulfillmentOption);
    if (isFulfillment && noProductFulfillment) {
      withEmpty.push({ label: "No Fulfillment", value: "none" }, ...ch);
    } else {
      withEmpty.push(...ch);
    }
    return withEmpty.map(({ label, value }) => (
      <MenuItem key={value} value={value}>
        {label}
      </MenuItem>
    ));
  }
  const productMatches = React.useCallback(
    (pr) => !selectedProduct || pr.id === Number(selectedProduct),
    [selectedProduct]
  );
  const fulfillmentOptMatches = React.useCallback(
    (fo) => {
      if (selectedFulfillment === "none") {
        return fo === null;
      }
      return !selectedFulfillment || fo?.id === Number(selectedFulfillment);
    },
    [selectedFulfillment]
  );
  const matchingItems = (picklist.orderItems || []).filter(
    (oi) =>
      productMatches(oi.offeringProduct.product) &&
      fulfillmentOptMatches(oi.fulfillmentOption)
  );
  const productsById = keyBy(map(matchingItems, "offeringProduct.product"), "id");
  const fulfillmentsById = keyBy(map(matchingItems, "fulfillmentOption"), "id");
  const productIdsAndQuantities = {};
  const fulfillmentIdsAndProductQuantities = {};
  matchingItems.forEach(({ offeringProduct, fulfillmentOption, quantity }) => {
    const pid = offeringProduct.product.id;
    productIdsAndQuantities[pid] ||= 0;
    productIdsAndQuantities[pid] += quantity;
    // Represent no fulfillment with zero index
    const fulfillmentOptionId = fulfillmentOption?.id || 0;
    fulfillmentIdsAndProductQuantities[fulfillmentOptionId] ||= {};
    fulfillmentIdsAndProductQuantities[fulfillmentOptionId][pid] ||= 0;
    fulfillmentIdsAndProductQuantities[fulfillmentOptionId][pid] += quantity;
  });
  const fulfillmentAndProductQuantityRows = [];
  Object.entries(fulfillmentIdsAndProductQuantities).forEach(([fid, pq]) => {
    Object.entries(pq).forEach(([pid, q]) => {
      fulfillmentAndProductQuantityRows.push({
        product: productsById[pid],
        fulfillmentOption: fulfillmentsById[fid],
        quantity: q,
      });
    });
  });
  const orderItemDownloadUrl = api.makeUrl(
    `/adminapi/v1/commerce_offerings/${id}/picklist/download/order_items`,
    {}
  );
  return (
    <>
      {!isEmpty(picklist) && (
        <>
          <Typography variant="h5" gutterBottom>
            <Link to={`/offering/${id}`}>Offering {id}</Link> Pick/Pack List
          </Typography>
          <Stack direction="row" gap={1} sx={{ marginY: 1 }}>
            <FormControl sx={{ flex: 1, maxWidth: 300 }}>
              <InputLabel>Product</InputLabel>
              <Select
                value={selectedProduct}
                label="Product"
                onChange={(e) => setSearchParam("product", e.target.value || null)}
              >
                {selectFilterMenuItems(productChoices, false)}
              </Select>
            </FormControl>
            <FormControl sx={{ flex: 1, maxWidth: 300 }}>
              <InputLabel>Fulfillment</InputLabel>
              <Select
                value={selectedFulfillment}
                label="Fulfillment"
                onChange={(e) => setSearchParam("fulfillment", e.target.value || null)}
              >
                {selectFilterMenuItems(fulfillmentChoices, true)}
              </Select>
            </FormControl>
            <IconButton href={orderItemDownloadUrl.toString()}>
              <DownloadIcon />
            </IconButton>
          </Stack>
          <SimpleTable
            className="picklist-table"
            headers={["Product", "Qty"]}
            rows={Object.entries(productIdsAndQuantities).map(([pid, quantity]) => ({
              product: productsById[pid],
              quantity,
            }))}
            getKey={(row) => row.product.id}
            toCells={(row) => [
              <AdminLink key="product" model={row.product}>
                {row.product.name}
              </AdminLink>,
              row.quantity,
            ]}
            tableProps={{ size: "small" }}
          />
          <SimpleTable
            className="picklist-table"
            headers={["Product", "Fulfillment", "Qty"]}
            rows={fulfillmentAndProductQuantityRows}
            getKey={(row) => `${row.product.id}-${row.fulfillmentOption?.id || 0}`}
            toCells={(row) => [
              <AdminLink key="product" model={row.product} title={row.product}>
                {row.product.name}
              </AdminLink>,
              row.fulfillmentOption ? row.fulfillmentOption.description : "-",
              row.quantity,
            ]}
            tableProps={{ size: "small" }}
          />
          <SimpleTable
            className="picklist-table"
            headers={[
              "Serial",
              "Member",
              "Phone",
              "Phone (last 4)",
              "Qty",
              "Product",
              "Fulfillment",
              "Status",
            ]}
            rows={matchingItems}
            getKey={(row) => row.id}
            toCells={(row) => [
              row.serial,
              <AdminLink key="member" model={row.member} title={row.member}>
                {row.member.name}
              </AdminLink>,
              row.member.formattedPhone,
              row.member.phoneLast4,
              row.quantity,
              <AdminLink
                key="product"
                model={row.offeringProduct}
                title={row.offeringProduct}
              >
                {row.offeringProduct.product.name}
              </AdminLink>,
              row.fulfillmentOption ? row.fulfillmentOption.description : "-",
              row.status,
            ]}
            tableProps={{ size: "small" }}
          />
        </>
      )}
    </>
  );
}
