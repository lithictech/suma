import Anchor from "@restart/ui/Anchor";
import React from "react";
import Dropdown from "react-bootstrap/Dropdown";

/**
 * react-bootstrap's Dropdown.Item always sets aria-selected, which is not
 * allowed on the button or link it renders (4.1.2), so assistive technology
 * may ignore it. Drop it, and mark the chosen item with aria-current instead,
 * which is allowed on any element.
 */
const ItemAnchor = React.forwardRef(function ItemAnchor(
  { "aria-selected": selected, ...rest },
  ref
) {
  return <Anchor ref={ref} aria-current={selected ? "true" : undefined} {...rest} />;
});

/**
 * Use in place of Dropdown.Item.
 */
const DropdownItem = React.forwardRef(function DropdownItem(props, ref) {
  return <Dropdown.Item ref={ref} as={ItemAnchor} {...props} />;
});

export default DropdownItem;
