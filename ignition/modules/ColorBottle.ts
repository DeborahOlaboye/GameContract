
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { parseUnits } from "viem";

const ColorBottleModule = buildModule("ColorBottleModule", (m) => {

  const maxDeadline = parseUnits("1800", 0);
  const color = m.contract("ColorBottle",[BigInt(maxDeadline)]);

  return { color };
});

export default ColorBottleModule;
