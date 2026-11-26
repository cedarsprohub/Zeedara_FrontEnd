// Wording shown on /terms, /privacy and /cookies until the store writes its own under
// Admin › Settings › Legal. Kept general on purpose: it describes how this
// storefront actually works (accounts, Paystack, delivery) without making
// promises the store hasn't made.

export const DEFAULT_TITLES = {
  terms: "Terms & Conditions",
  privacy: "Privacy Policy",
  cookies: "Cookie Policy",
};

export const DEFAULT_MARKDOWN = {
  terms: `These terms apply to every order placed on this website. By creating an account or placing an order you agree to them.

## Orders and accounts

- You need an account to place an order. Keep your sign-in details private; you are responsible for orders placed from your account.
- An order is confirmed once payment has been verified. We will email you a confirmation with your order number.
- We may cancel an order if an item is out of stock or a price was shown in error. If that happens after payment, you will receive a full refund.

## Prices and payment

- Prices are shown in Nigerian Naira and include any taxes stated at checkout. Delivery fees are shown before you pay.
- Card and bank payments are processed securely by Paystack. We never see or store your full card details.

## Delivery

- Delivery times shown at checkout are estimates. We will keep you updated by email if your order is delayed.
- Please make sure your delivery address and phone number are correct; couriers use them to reach you.

## Returns and refunds

- If an item arrives damaged or is not what you ordered, contact us and request a return from your account.
- For hygiene reasons some items, such as worn wigs or opened skincare products, may not be returnable unless faulty.
- Approved refunds are paid back to the original payment method.

## Contact

If you have a question about these terms or an order, please get in touch using the contact details on this site.`,
  privacy: `This policy explains what personal information we collect when you shop with us, how we use it and the choices you have.

## What we collect

- **Account details:** your name, email address, phone number and password (stored securely, never in plain text).
- **Order details:** delivery addresses, the items you buy and your order history.
- **Payment details:** payments are handled by Paystack. We receive confirmation that a payment succeeded, not your card number.
- **Requests you send us:** custom wig requests, skincare consultation bookings, reviews and support messages.

## How we use it

- To process, deliver and support your orders and bookings.
- To send you order updates and service emails you have asked for.
- To prevent fraud and keep your account secure.

## Who we share it with

We share only what is needed with the services that help us run the store, such as our payment provider and delivery partners. We do not sell your personal information.

## Your choices

- You can view and update your details from your account at any time.
- You can ask us for a copy of the information we hold about you, or ask us to delete your account.

## Contact

If you have a question about this policy or your information, please get in touch using the contact details on this site.`,
  // Matches what the storefront actually stores: no analytics or advertising
  // trackers, only what sign-in, the cart and payment need.
  cookies: `This policy explains the small amount of information this website stores in your browser and why.

## What we store

We only store what the site needs to work. We do not use advertising or analytics cookies, and we do not track you across other websites.

- **Sign-in:** when you sign in, your browser keeps a session token so you stay signed in between pages and visits. Signing out removes it.
- **Your cart:** we remember the items in your cart so they are still there when you come back.

These are stored using your browser's local storage rather than traditional cookies, but they serve the same purpose and are covered by this policy.

## Payments

When you pay, you are taken to Paystack, our payment provider. Paystack may set its own cookies to process your payment securely and prevent fraud. Those are covered by Paystack's own privacy and cookie policies.

## Managing this information

You can clear stored site data at any time from your browser settings. If you do, you will be signed out and your cart may be emptied. Because everything we store is needed for the site to work, there is nothing to switch off without affecting sign-in or checkout.

## Contact

If you have a question about this policy, please get in touch using the contact details on this site.`,
};
