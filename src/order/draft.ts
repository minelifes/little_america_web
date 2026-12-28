import type { DeliveryData } from "../components/order/OrderDeliveryStep";
import type { PersonalData } from "../components/order/OrderUserDataStep";

/**
 * What the client typed at the checkout, for when they leave it to change the cart and come back.
 * Only in memory: it is personal, so it must not stay in a shared browser.
 */
interface CheckoutDraft {
  personal: PersonalData;
  delivery: DeliveryData;
}

let draft: CheckoutDraft | null = null;

export const checkoutDraft = () => draft;
export const keepCheckoutDraft = (value: CheckoutDraft | null) => {
  draft = value;
};
