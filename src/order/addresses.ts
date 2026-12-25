import type { AddressRequest, ClientAddress, NPWarehouse } from "../api/types";
import { NOVA_POST_ID } from "./deliveryMethods.ts";

/** The server keeps no more. */
export const MAX_ADDRESSES = 20;

/** What an address and the delivery step of the checkout have in common. */
export type Place = Pick<
  ClientAddress,
  "npCity" | "npWarehouse" | "ukrpostIndex" | "ukrpostArea" | "ukrpostDistrict" | "ukrpostCity"
>;

export function placeText(address: Place & { deliveryService: number }): string {
  const parts =
    address.deliveryService === NOVA_POST_ID
      ? ["Нова Пошта", address.npCity?.title, address.npWarehouse?.title]
      : ["Укрпошта", address.ukrpostIndex, address.ukrpostArea, address.ukrpostDistrict, address.ukrpostCity];
  return parts.filter(Boolean).join(", ");
}

/** Null when the address is for the client themselves. */
export const recipientText = (address: ClientAddress): string | null =>
  address.phone ? [address.lastname, address.name, address.phone].filter(Boolean).join(" ") : null;

/** Nova Poshta closes branches. An empty list means that it could not be loaded. */
export const isBranchClosed = (address: ClientAddress | undefined, branches: NPWarehouse[] | undefined): boolean =>
  address?.deliveryService === NOVA_POST_ID &&
  !!branches?.length &&
  !branches.some((b) => b.ref === address.npWarehouse?.ref);

/** Whether the typed address will be saved. `chosen` is null until the client touches the checkbox. */
export const savesAddress = (chosen: boolean | null, addresses: ClientAddress[] | undefined): boolean =>
  chosen ?? addresses?.length === 0;

/** What the checkout sends about "Мої адреси". */
export function addressChoice(
  delivery: { addressId: string | null; saveAddress: boolean | null; addressTitle: string },
  addresses: ClientAddress[] | undefined,
): { addressId?: string; saveAddress?: boolean; addressTitle?: string } {
  if (delivery.addressId) return { addressId: delivery.addressId, saveAddress: false };
  // The list is not known: the server saves the address if it is the first one.
  if (delivery.saveAddress === null && !addresses) return {};
  const saveAddress = savesAddress(delivery.saveAddress, addresses);
  const title = delivery.addressTitle.trim();
  return { saveAddress, ...(saveAddress && title ? { addressTitle: title } : {}) };
}

export interface AddressForm {
  title: string;
  deliveryService: number;
  npCity: ClientAddress["npCity"] | null;
  npWarehouse: ClientAddress["npWarehouse"] | null;
  ukrpostIndex: string;
  ukrpostArea: string;
  ukrpostDistrict: string;
  ukrpostCity: string;
  forOther: boolean;
  name: string;
  lastname: string;
  /** 9 digits, see order/phone.ts. */
  phone: string;
  main: boolean;
}

export const addressForm = (address?: ClientAddress): AddressForm => ({
  title: address?.title ?? "",
  deliveryService: address?.deliveryService ?? NOVA_POST_ID,
  npCity: address?.npCity ?? null,
  npWarehouse: address?.npWarehouse ?? null,
  ukrpostIndex: address?.ukrpostIndex ?? "",
  ukrpostArea: address?.ukrpostArea ?? "",
  ukrpostDistrict: address?.ukrpostDistrict ?? "",
  ukrpostCity: address?.ukrpostCity ?? "",
  forOther: !!address?.phone,
  name: address?.name ?? "",
  lastname: address?.lastname ?? "",
  phone: (address?.phone ?? "").replace(/\D/g, "").slice(-9),
  main: address?.main ?? false,
});

export function addressRequest(form: AddressForm): AddressRequest {
  const isNovaPost = form.deliveryService === NOVA_POST_ID;
  return {
    title: form.title.trim(),
    deliveryService: form.deliveryService,
    main: form.main,
    ...(isNovaPost
      ? { npCity: form.npCity ?? undefined, npWarehouse: form.npWarehouse ?? undefined }
      : {
          ukrpostIndex: form.ukrpostIndex.trim(),
          ukrpostArea: form.ukrpostArea.trim(),
          ukrpostDistrict: form.ukrpostDistrict.trim(),
          ukrpostCity: form.ukrpostCity.trim(),
        }),
    ...(form.forOther
      ? { name: form.name.trim(), lastname: form.lastname.trim(), phone: `+380${form.phone}` }
      : {}),
  };
}
