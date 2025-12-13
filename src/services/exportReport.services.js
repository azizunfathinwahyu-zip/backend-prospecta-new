import PDFDocument from "pdfkit";

export const generateReportPDF = (reports, res) => {
  const doc = new PDFDocument({ margin: 20 });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    "attachment; filename=sales-reports.pdf"
  );

  const acceptedCustomer = reports.filter((r) => r.status === "accepted");
  const rejectedCustomer = reports.filter((r) => r.status === "rejected");

  doc.pipe(res);

  doc.fontSize(20).font("Helvetica-Bold").text("Sales Customer Report");
  doc.fontSize(10).text(`#${reports[0].salesId}`).moveDown(0.2);
  doc.text(`Date: ${new Date().toLocaleDateString()}`);

  doc.moveDown(2);

  doc.fontSize(12).font("Helvetica");
  doc.text(`Contacted Customers: ${reports.length}`).moveDown(0.5);
  doc.text(`Accepted Customers: ${acceptedCustomer.length}`).moveDown(0.5);
  doc.text(`Rejected Customers: ${rejectedCustomer.length}`).moveDown(2);

  doc.fontSize(12).font("Helvetica-Bold");

  doc.text("No", 20, doc.y, { continued: true });
  doc.text("Customer ID", 30, doc.y, { continued: true });
  doc.text("Name", 50, doc.y, { continued: true });
  doc.text("Phone", 130, doc.y, { continued: true });
  doc.text("Status", 188, doc.y, { continued: true });
  doc.text("Date", 205);

  doc.moveDown(0.5);
  doc.moveTo(20, doc.y).lineTo(570, doc.y).stroke();
  doc.moveDown(0.8);

  doc.fontSize(10).font("Helvetica");

  reports.forEach((r, i) => {
    const y = doc.y;

    doc.text(i + 1, 20, y);
    doc.text(r.customerID || "-", 45, y);
    doc.text(r.customerName || "-", 135, y);
    doc.text(r.customerPhone || "-", 250, y);

    const status =
      r.status.charAt(0).toUpperCase() + r.status.slice(1).toLowerCase();
    doc.text(status || "-", 345, y);

    doc.text(
      r.contactingDate ? new Date(r.contactingDate).toLocaleDateString() : "-",
      397,
      y
    );

    doc.moveDown(0.5);
  });

  doc.end();
};
