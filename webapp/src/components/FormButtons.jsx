import { t } from "../localization";
import clsx from "clsx";
import isUndefined from "lodash/isUndefined";
import React from "react";
import Button from "react-bootstrap/Button";
import Stack from "react-bootstrap/Stack";

const FormButtons = React.forwardRef(
  ({ primaryProps, secondaryProps, variant, margin, back, className, style }, ref) => {
    const defaultBack = React.useCallback(() => window.history.back(), []);
    if (back) {
      secondaryProps = {
        children: t("common.back"),
        // Same name as the Back link at the top of the page (BackBreadcrumb), which
        // does the same thing, so the two are identified consistently (3.2.4).
        "aria-label": t("common.back_previous"),
        onClick: defaultBack,
      };
    }
    if (isUndefined(margin)) {
      margin = 4;
    }
    // Each button should be at least 1/3 of the width, leading some nice room to the sides,
    // or allowing wide button content to grow. We could move this to justify-end in some cases
    // if it looks nicer.
    const btnStyle = { minWidth: "33%" };
    variant = variant || "outline-primary";
    return (
      <div ref={ref} className={clsx(`mt-${margin}`, className)} style={style}>
        <Stack gap={2} direction="horizontal" className="justify-content-center">
          {secondaryProps && (
            <Button
              variant="outline-secondary"
              className="h-100"
              style={btnStyle}
              {...secondaryProps}
            />
          )}
          {primaryProps && (
            <Button
              variant={variant}
              className="h-100"
              style={btnStyle}
              type="submit"
              {...primaryProps}
            />
          )}
        </Stack>
      </div>
    );
  }
);
export default FormButtons;
