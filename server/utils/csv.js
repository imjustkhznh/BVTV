'use strict';

/**
 * Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
 * and emit UTF-8 BOM CSV so Microsoft Excel opens Vietnamese accents properly.
 */
function escapeCsvCell(value) {
  let str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsv(headers, rows) {
  const lines = [];
  lines.push(headers.map((h) => escapeCsvCell(h.label)).join(','));
  for (const row of rows) {
    lines.push(headers.map((h) => escapeCsvCell(typeof h.value === 'function' ? h.value(row) : row[h.key])).join(','));
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

module.exports = {
  escapeCsvCell,
  buildCsv,
};
