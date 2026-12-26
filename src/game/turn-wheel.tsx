import { KING } from "../../shared/cards.ts";
import { Wheel } from "../art/wheel.tsx";
import { useSecondsLeft } from "../state/use-seconds-left.ts";

/** Marks whose turn it is. In the last thirteen seconds it loses one paddle per second. */
export function TurnWheel({ endsAt }: { endsAt: number | null }) {
  const seconds = useSecondsLeft(endsAt);
  const isCounting = seconds !== null && seconds <= KING;
  return (
    <span className={`turn-wheel${isCounting ? " is-counting" : ""}`} data-anchor="wheel">
      <Wheel paddles={isCounting ? seconds : KING} />
    </span>
  );
}
