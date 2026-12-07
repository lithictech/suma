import { t } from "../localization";
import clsx from "clsx";
import isArray from "lodash/isArray";
import React from "react";

/**
 * @param {string|Array} message Localization key, or [key, vars].
 * @param {boolean=} center
 * @param {string=} className
 * @param {boolean=} silent If true, do not make this a live region. Use when the
 *   message is announced some other way, so it is not read twice.
 */
export default function FormSuccess({ message, center, className, silent }) {
  if (!message) {
    return null;
  }
  let msgkey, vars;
  if (isArray(message)) {
    msgkey = message[0];
    vars = message[1];
  } else {
    msgkey = message;
    vars = {};
  }
  const msg = t(msgkey, { ...vars });
  return (
    <p
      className={clsx("d-block text-success small", center && "text-center", className)}
      role={silent ? undefined : "status"}
    >
      {msg}
    </p>
  );
}
