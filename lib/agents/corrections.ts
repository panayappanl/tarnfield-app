// Puts a person's corrections into the reader's details. No AI here.

import { z } from "zod";
import { businessTypes } from "../../data/company-rules";
import { getTotalValue, correctionSource, replyFile, type Detail, type ReaderResult } from "./reader";

// The details a person can correct, and what counts as a valid new value.
const text = z.string().trim().min(1);
const requestFields = {
  companyName: text,
  businessType: z.enum(businessTypes),
  startDate: z.iso.date(),
  claimCount: z.number().int().min(0),
};
const buildingFields = {
  address: text,
  value: z.number().positive(),
  yearBuilt: z.number().int().min(1000).max(2100),
};

export type RequestField = keyof typeof requestFields;
export type BuildingField = keyof typeof buildingFields;

export type Correction = {
  field: RequestField | BuildingField;
  building: { index: number; address: string | null } | null; // null for request fields
  value: string | number;
  isBeforeReply: boolean; // true if a newer broker reply has arrived since
};

type AnyDetail = Detail<string | number>;

function isBuildingField(field: string): field is BuildingField {
  return field in buildingFields;
}

export function checkNewValue(field: RequestField | BuildingField, value: unknown) {
  const schema = isBuildingField(field) ? buildingFields[field] : requestFields[field];
  if (!schema) throw new Error("This detail cannot be corrected.");
  const checked = schema.safeParse(value);
  if (!checked.success) throw new Error(`The new value is not valid: ${checked.error.issues[0].message}`);
  return checked.data;
}

// Finds a building by its address, because the reader may list buildings in another order.
function findBuilding(details: ReaderResult, building: Correction["building"]) {
  if (!building) throw new Error("Say which building to correct.");
  const { index, address } = building;
  const found =
    address === null
      ? details.buildings[index]
      : details.buildings.find((item) => item.address && "value" in item.address && item.address.value === address);
  if (!found) throw new Error(`A correction could not be used: building "${address ?? index + 1}" was not found.`);
  return found;
}

// Gets the value now used for a detail.
export function getDetail(details: ReaderResult, { field, building }: Pick<Correction, "field" | "building">): AnyDetail {
  return isBuildingField(field) ? findBuilding(details, building)[field] : details[field];
}

function getReply(detail: AnyDetail) {
  if (!detail) return undefined;
  const items = "conflict" in detail ? detail.conflict : [detail];
  return items.find(({ file }) => file === replyFile);
}

export function applyCorrection(details: ReaderResult, correction: Correction): ReaderResult {
  const { field, value, isBeforeReply } = correction;
  const corrected = { value, file: correctionSource, quote: String(value) } as const;

  // A newer broker reply that says something else must not be hidden.
  const reply = getReply(getDetail(details, correction));
  const newDetail: AnyDetail =
    isBeforeReply && reply && reply.value !== value ? { conflict: [reply, corrected] } : corrected;

  if (!isBuildingField(field)) return { ...details, [field]: newDetail };

  const target = findBuilding(details, correction.building);
  const buildings = details.buildings.map((item) => (item === target ? { ...item, [field]: newDetail } : item));
  return { ...details, buildings, totalValue: getTotalValue(buildings) };
}
