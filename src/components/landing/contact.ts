export const CONTACT_EMAIL = "hamcsoftmx@gmail.com";
export const CONTACT_PHONE_DISPLAY = "322 215 1711";

const CONTACT_PHONE_E164 = "523222151711";

export function whatsappUrl(message: string) {
  return `https://wa.me/${CONTACT_PHONE_E164}?text=${encodeURIComponent(message)}`;
}
