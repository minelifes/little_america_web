import { STORE_HOURS } from "../../legal/seller";

/** Where and when to come for an order, for a client who chose a pickup. The wording is from Vadym. */
export default function PickupInvitation() {
  return (
    <>
      Очікуємо вас в нашому магазині за адресою м. Луцьк, вул. Богдана Хмельницького 40а/1.
      <br />
      Графік роботи: {STORE_HOURS}.
    </>
  );
}
