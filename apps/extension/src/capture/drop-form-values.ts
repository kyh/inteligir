const LABELLED_INPUT_TYPES = new Set(["button", "image", "reset", "submit"]);

const EDITABLE = '[contenteditable]:not([contenteditable="false" i]), [role="textbox"]';

/** Empties every field, choice and box a person can type into, keeping only a button's label. */
export const dropFormValues = (root: ParentNode) => {
  for (const input of root.querySelectorAll("input")) {
    // Untrimmed, since a browser reads a padded type as no type, which is a text box.
    if (!LABELLED_INPUT_TYPES.has(input.getAttribute("type")?.toLowerCase() ?? "")) {
      input.removeAttribute("value");
    }

    input.removeAttribute("checked");
  }

  for (const option of root.querySelectorAll("option")) {
    option.removeAttribute("selected");
  }

  for (const textarea of root.querySelectorAll("textarea")) {
    textarea.textContent = "";
  }

  for (const editable of root.querySelectorAll(EDITABLE)) {
    editable.replaceChildren();
  }

  // A saved copy writes each shadow root as a template, whose content no query above reaches.
  for (const template of root.querySelectorAll("template")) {
    dropFormValues(template.content);
  }
};
