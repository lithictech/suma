import useValidationError from "../state/useValidationError";
import FormText from "./FormText";
import clsx from "clsx";
import React from "react";
import Form from "react-bootstrap/Form";

/**
 * Represents a list of Bootstrap Form.Check radio inputs that passes
 * react-hook-form validation.
 * @param {Array<{id: string, label: string|JSX.Element}>} inputs List of
 *  objects with id and label props of the radio inputs to render. The id will
 *  be compared against the selected value to check the appropriate radio input.
 * @param {string} selected The value to compare against the checked radio id.
 * @param {string} name 'name' attribute for the input (and validation)
 * @param {string} className Form.Check classname attribute.
 * @param {string|JSX.Element} legend Label for the whole group. When given, the radios
 *  are wrapped in a fieldset with this as its legend. When omitted, the caller
 *  is responsible for grouping the radios (usually with its own fieldset/legend).
 * @param {string} legendClassName Classes for the legend (e.g. "h5" to keep heading styling).
 * @param {JSX.Element} description Optional content rendered between the legend and the radios.
 * @param {string} text Helper that goes in a Form.Text.
 * @param {function} onChange Handles input changes with radio element event.
 * @param {boolean} required Adds react-hook-form validation
 * @param register The react-hook-form register function.
 * @param errors Something like `formState: { errors }` from react-hook-form.
 * @param rest Passed through to the component.
 */
export default function FormRadioInputs({
  inputs,
  selected,
  name,
  className,
  legend,
  legendClassName,
  description,
  text,
  onChange,
  required,
  register,
  errors,
  ...rest
}) {
  const registerOptions = { required };
  const message = useValidationError(name, errors, registerOptions, {
    required: "forms.invalid_required",
  });
  const feedbackId = `${name}-feedback`;
  const body = (
    <>
      {description}
      {inputs.map(({ id, label }, idx) => (
        <Form.Check
          {...register(name, registerOptions)}
          key={id}
          id={id}
          value={id}
          label={label}
          type="radio"
          // A fieldset keeps its children's margins inside it, so the last radio's
          // bottom margin would add space that used to collapse into the parent's.
          className={clsx(className, legend && idx === inputs.length - 1 && "mb-0")}
          // It's unusual to highlight the checkbox label itself when it's required,
          // but to draw more attention to it, we highlight the label and the tooltip
          // below the checkboxes.
          isInvalid={!!message}
          // Say a choice is required, and describe each radio by the error when it
          // shows. Before, the error was only red text after the group (1.3.1, 3.3.1).
          required={required || undefined}
          aria-describedby={message ? feedbackId : undefined}
          checked={selected === id}
          onChange={onChange}
          {...rest}
        />
      ))}
      <Form.Control.Feedback
        id={feedbackId}
        type="invalid"
        // Polite live region, so the error is announced when it appears (4.1.3).
        aria-live="polite"
        className={message ? "d-block" : "d-none"}
      >
        {message}
      </Form.Control.Feedback>
      {text && <FormText>{text}</FormText>}
    </>
  );
  if (!legend) {
    return body;
  }
  return (
    <fieldset aria-describedby={message ? feedbackId : undefined}>
      <legend className={legendClassName}>{legend}</legend>
      {body}
    </fieldset>
  );
}
