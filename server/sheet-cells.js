"use strict";

/**
 * Text a person typed must stay text.
 *
 * Rows are written with USER_ENTERED so dates and TRUE/FALSE keep their type,
 * and that mode also runs anything starting with "=" as a formula. A formula
 * in this spreadsheet could read the roster. A leading apostrophe is how
 * Sheets marks a cell as plain text, and it is not part of the stored value.
 */

const FORMULA_START = /^[=+\-@]/;

function literalCell(value) {
  if (typeof value !== "string") return value;
  return FORMULA_START.test(value.trimStart()) ? `'${value}` : value;
}

function literalRow(row) {
  return row.map(literalCell);
}

module.exports = { literalCell, literalRow };
