import Chip, { type ChipProps } from "@mui/material/Chip";
import { statusLabels, type Status } from "@/lib/status";

const colors: Record<Status, ChipProps["color"]> = {
  new: "primary",
  reading: "default",
  "waiting for broker": "warning",
  "ready for decision": "info",
  "with senior": "secondary",
  decided: "success",
  failed: "error",
};

export function StatusChip({ status }: { status: Status }) {
  return <Chip size="small" variant="outlined" color={colors[status]} label={statusLabels[status]} />;
}
