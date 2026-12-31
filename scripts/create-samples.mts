// Creates the sample broker requests in data/samples.
// Run it with: npm run samples
// The companies, brokers and addresses are all made up.

import { createWriteStream } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { finished } from "node:stream/promises";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";

type Building = {
  address: string;
  value: number;
  yearBuilt?: number; // left out when the broker forgot to give it
};

type Claim = {
  date: string;
  type: string;
  amount: number;
};

type Email = {
  brokerName: string;
  subject: string;
  message: string;
  date: string;
};

type Sample = {
  folder: string;
  company: string;
  businessType: string;
  description: string;
  startDate: string;
  email: Email;
  buildings: Building[];
  claims: Claim[];
  brokerReply?: Email;
};

const samples: Sample[] = [
  {
    folder: "delmar-print-works",
    company: "Delmar Print Works",
    businessType: "Printing",
    description: "Commercial printing of brochures, catalogs and packaging.",
    startDate: "March 1, 2027",
    email: {
      brokerName: "Halden Brokerage",
      subject: "Property insurance request - Delmar Print Works",
      message:
        "Hello,\n\nPlease find attached the papers for Delmar Print Works, a printing company with three buildings in Ohio. They would like cover to start on March 1, 2027.\n\nKind regards,\nHalden Brokerage",
      date: "2026-12-14T09:20:00Z",
    },
    buildings: [
      { address: "410 Foundry Street, Dayton, OH", value: 7_200_000 },
      { address: "88 Harbor Road, Toledo, OH", value: 6_100_000 },
      { address: "1525 Mill Avenue, Akron, OH", value: 5_100_000 },
    ],
    claims: [{ date: "June 12, 2024", type: "Water damage", amount: 48_000 }],
    brokerReply: {
      brokerName: "Halden Brokerage",
      subject: "Re: Property insurance request - Delmar Print Works",
      message:
        "Hello,\n\nAll three buildings (Dayton, Toledo and Akron) were built in 1985.\n\nKind regards,\nHalden Brokerage",
      date: "2026-12-16T14:05:00Z",
    },
  },
  {
    folder: "tolland-furniture",
    company: "Tolland Furniture",
    businessType: "Furniture",
    description: "Makes and sells wooden tables, chairs and cabinets.",
    startDate: "February 15, 2027",
    email: {
      brokerName: "Pike and Lowe",
      subject: "New property request - Tolland Furniture",
      message:
        "Hello,\n\nWe are looking for property cover for our client Tolland Furniture. They have two buildings and would like to start on February 15, 2027. The papers are attached.\n\nBest regards,\nPike and Lowe",
      date: "2026-12-15T11:45:00Z",
    },
    buildings: [
      {
        address: "27 Carver Lane, Grand Rapids, MI",
        value: 8_400_000,
        yearBuilt: 1992,
      },
      {
        address: "640 Station Road, Lansing, MI",
        value: 3_900_000,
        yearBuilt: 2004,
      },
    ],
    claims: [{ date: "October 3, 2023", type: "Storm damage", amount: 21_500 }],
  },
  {
    folder: "orrin-cold-storage",
    company: "Orrin Cold Storage",
    businessType: "Cold storage",
    description: "Stores frozen and chilled food for grocery suppliers.",
    startDate: "April 1, 2027",
    email: {
      brokerName: "Halden Brokerage",
      subject: "Property insurance request - Orrin Cold Storage",
      message:
        "Hello,\n\nPlease see the attached papers for Orrin Cold Storage. They run two refrigerated warehouses and need cover from April 1, 2027.\n\nKind regards,\nHalden Brokerage",
      date: "2026-12-17T08:30:00Z",
    },
    buildings: [
      {
        address: "300 Lakeside Drive, Green Bay, WI",
        value: 9_500_000,
        yearBuilt: 1998,
      },
      {
        address: "72 Depot Street, Madison, WI",
        value: 6_300_000,
        yearBuilt: 2011,
      },
    ],
    claims: [
      { date: "August 21, 2025", type: "Equipment breakdown", amount: 67_000 },
    ],
  },
  {
    folder: "benning-hotels",
    company: "Benning Hotels",
    businessType: "Hotels",
    description: "Runs three city hotels with restaurants and meeting rooms.",
    startDate: "March 15, 2027",
    email: {
      brokerName: "Carrow Partners",
      subject: "Benning Hotels - property insurance",
      message:
        "Hello,\n\nOur client Benning Hotels would like property cover for three hotels, starting on March 15, 2027. All papers are attached.\n\nThank you,\nCarrow Partners",
      date: "2026-12-18T15:10:00Z",
    },
    buildings: [
      {
        address: "1 Riverside Plaza, Nashville, TN",
        value: 18_000_000,
        yearBuilt: 2001,
      },
      {
        address: "215 Market Street, Knoxville, TN",
        value: 13_500_000,
        yearBuilt: 1988,
      },
      {
        address: "940 Union Avenue, Memphis, TN",
        value: 10_500_000,
        yearBuilt: 1995,
      },
    ],
    claims: [
      { date: "January 9, 2023", type: "Water damage", amount: 35_000 },
      { date: "July 27, 2025", type: "Kitchen fire", amount: 82_000 },
    ],
  },
];

function formatDollars(amount: number) {
  return `$${amount.toLocaleString("en-US")}`;
}

function getTotalValue(sample: Sample) {
  return sample.buildings.reduce((total, building) => total + building.value, 0);
}

async function writeJson(path: string, content: unknown) {
  await writeFile(path, JSON.stringify(content, null, 2) + "\n");
}

// Writes a simple PDF: a title, then one line of text per item.
async function writePdf(path: string, title: string, lines: string[]) {
  const pdf = new PDFDocument({ margin: 60, info: { Title: title } });
  const file = createWriteStream(path);
  pdf.pipe(file);
  pdf.fontSize(18).text(title).moveDown();
  pdf.fontSize(11);
  for (const line of lines) {
    if (line === "") pdf.moveDown();
    else pdf.text(line);
  }
  pdf.end();
  await finished(file);
}

function getApplicationLines(sample: Sample) {
  const lines = [
    `Company name: ${sample.company}`,
    `Business type: ${sample.businessType}`,
    `Business description: ${sample.description}`,
    `Broker: ${sample.email.brokerName}`,
    `Requested start date: ${sample.startDate}`,
    `Number of buildings: ${sample.buildings.length}`,
    `Total value: ${formatDollars(getTotalValue(sample))}`,
  ];
  sample.buildings.forEach((building, index) => {
    lines.push(
      "",
      `Building ${index + 1}`,
      `Address: ${building.address}`,
      `Value: ${formatDollars(building.value)}`,
      `Year built: ${building.yearBuilt ?? ""}`,
    );
  });
  return lines;
}

function getClaimsLines(sample: Sample) {
  const lines = [
    `Company name: ${sample.company}`,
    "Period covered: last 5 years",
    `Number of claims: ${sample.claims.length}`,
  ];
  sample.claims.forEach((claim, index) => {
    lines.push(
      "",
      `Claim ${index + 1}`,
      `Date: ${claim.date}`,
      `Type: ${claim.type}`,
      `Amount paid: ${formatDollars(claim.amount)}`,
      "Status: Closed",
    );
  });
  return lines;
}

function getCoveringNoteLines(sample: Sample) {
  return [
    "To: Tarnfield",
    `From: ${sample.email.brokerName}`,
    `Client: ${sample.company}`,
    "",
    `We are asking for property insurance for ${sample.company}.`,
    sample.description,
    "",
    `The request covers ${sample.buildings.length} buildings with a total value of ${formatDollars(getTotalValue(sample))}.`,
    `The client would like cover to start on ${sample.startDate}.`,
    "",
    "Attached: application, list of locations and claims history.",
  ];
}

async function writeLocations(path: string, buildings: Building[]) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Locations");
  sheet.columns = [
    { header: "Address", key: "address", width: 40 },
    { header: "Value (USD)", key: "value", width: 16 },
    { header: "Year built", key: "yearBuilt", width: 12 },
  ];
  sheet.getRow(1).font = { bold: true };
  sheet.getColumn("value").numFmt = "$#,##0";
  sheet.addRows(buildings);
  await workbook.xlsx.writeFile(path);
}

for (const sample of samples) {
  const folder = `data/samples/${sample.folder}`;
  await mkdir(folder, { recursive: true });

  await writeJson(`${folder}/email.json`, sample.email);
  await writePdf(`${folder}/application.pdf`, "Property Insurance Application", getApplicationLines(sample));
  await writeLocations(`${folder}/locations.xlsx`, sample.buildings);
  await writePdf(`${folder}/claims.pdf`, "Claims History", getClaimsLines(sample));
  await writePdf(`${folder}/covering-note.pdf`, "Covering Note", getCoveringNoteLines(sample));
  if (sample.brokerReply) {
    await writeJson(`${folder}/broker-reply.json`, sample.brokerReply);
  }

  console.log(`Created ${folder}`);
}
