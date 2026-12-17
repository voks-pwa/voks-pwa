import type { RewardRedemption } from "../types";

import { RedemptionRow } from "./RedemptionRow";

interface Props {
  redemptions: RewardRedemption[];
}

export function RedemptionTable({
  redemptions,
}: Props) {
  return (
    <div
      className="
        overflow-x-auto
        rounded-3xl
        bg-white
        shadow-sm
      "
    >
      <table className="w-full min-w-[640px]">

        <thead>

          <tr
            className="
              border-b
              bg-gray-50
            "
          >
            <th className="p-4 text-left">
              Reward
            </th>

            <th className="text-left">
              User
            </th>

            <th className="text-left">
              Cost
            </th>

            <th className="text-left">
              Status
            </th>

            <th className="text-left">
              Date
            </th>

            <th className="text-left">
              Action
            </th>

          </tr>

        </thead>

        <tbody>

          {redemptions.map((item) => (
            <RedemptionRow
              key={item.id}
              redemption={item}
            />
          ))}

        </tbody>

      </table>

    </div>
  );
}