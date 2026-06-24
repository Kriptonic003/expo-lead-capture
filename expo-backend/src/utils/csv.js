const { Parser } = require("json2csv");
const logger = require("./logger");

/**
 * Convert an array of lead objects to CSV string
 * @param {Array} leads - Array of lead records from DB
 * @returns {string} CSV formatted string
 */
function leadsToCSV(leads) {
  const fields = [
    { label: "Lead ID", value: "id" },
    { label: "Name", value: "visitorName" },
    { label: "Email", value: "visitorEmail" },
    { label: "Company", value: "visitorCompany" },
    { label: "Designation", value: "visitorDesignation" },
    { label: "Notes", value: "notes" },
    { label: "Scanned At", value: (row) => new Date(row.scannedAt).toLocaleString("en-IN") },
  ];

  try {
    const parser = new Parser({ fields });
    return parser.parse(leads);
  } catch (err) {
    logger.error(`CSV export failed: ${err.message}`);
    throw new Error("Failed to generate CSV export");
  }
}

module.exports = { leadsToCSV };
