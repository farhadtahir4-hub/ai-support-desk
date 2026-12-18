import crypto from 'node:crypto';
import { createDemoProvider } from './services/ai/demo.js';

const ARTICLES = [
  {
    title: 'How refunds work',
    tags: ['billing', 'refund'],
    content: `Refunds are issued to the original payment method within 5-7 business days.
1. Open Orders in your dashboard and select the order.
2. Click "Request refund" and choose a reason.
3. You will receive a confirmation email with a refund reference number.
If you were charged twice for the same order, the duplicate charge is reversed automatically within 48 hours. Contact support with both transaction IDs if it is still visible after 48 hours.`,
  },
  {
    title: 'Resetting your password',
    tags: ['account', 'login', 'password'],
    content: `1. Go to the login page and click "Forgot password".
2. Enter the email address on your account.
3. Open the reset link we email you (valid for 30 minutes) and choose a new password.
If you don't receive the email, check your spam folder. After 5 failed login attempts your account is locked for 15 minutes for security.`,
  },
  {
    title: 'Tracking your order',
    tags: ['shipping', 'delivery', 'order'],
    content: `1. Open Orders and select the order to see its tracking number.
2. Click the tracking number to open the courier's live tracking page.
Standard delivery takes 3-5 business days and express delivery 1-2 business days. If tracking has not updated for more than 3 business days, contact support and we will open a trace with the courier.`,
  },
  {
    title: 'Changing or cancelling your subscription plan',
    tags: ['billing', 'subscription', 'plan'],
    content: `1. Go to Settings > Billing.
2. Click "Change plan" to upgrade or downgrade. Upgrades apply immediately and are prorated.
3. Click "Cancel subscription" to stop renewal. You keep access until the end of the current billing period.
Invoices for every payment are available under Settings > Billing > Invoices.`,
  },
  {
    title: 'Fixing webhook delivery failures',
    tags: ['technical', 'api', 'webhook', 'integration'],
    content: `1. Go to Settings > Developers > Webhooks and open the failing endpoint.
2. Check the delivery log for the HTTP status your server returned.
3. Your endpoint must respond with a 2xx status within 10 seconds, otherwise the delivery is retried up to 5 times with exponential backoff.
4. Verify the signature using the "X-ShopNest-Signature" header and your webhook secret.
After fixing your endpoint, click "Resend" on failed deliveries.`,
  },
  {
    title: 'Enabling two-factor authentication (2FA)',
    tags: ['account', 'security', '2fa'],
    content: `1. Go to Settings > Security and click "Enable 2FA".
2. Scan the QR code with an authenticator app.
3. Enter the 6-digit code to confirm, and save your backup codes somewhere safe.
If you lose access to your authenticator app, use a backup code to log in, then set up 2FA again.`,
  },
];

const TICKETS = [
  {
    customerName: 'Sarah Mitchell',
    customerEmail: 'sarah.mitchell@example.com',
    subject: 'Charged twice for my order!',
    body: 'I placed order #48213 yesterday and my card was charged twice for the same amount. This is unacceptable, I need the duplicate charge refunded immediately.',
    hoursAgo: 2,
  },
  {
    customerName: 'James Carter',
    customerEmail: 'james.carter@example.com',
    subject: 'Cannot log in to my account',
    body: 'I am unable to log in since this morning. I tried my password several times and now it says my account is locked. I need to access my store today.',
    hoursAgo: 5,
  },
  {
    customerName: 'Priya Sharma',
    customerEmail: 'priya.sharma@example.com',
    subject: 'Webhook deliveries failing',
    body: 'Our order webhooks started failing after we deployed a new server. The delivery log shows errors and our inventory sync is broken. Can you help us figure out what is wrong?',
    hoursAgo: 9,
  },
  {
    customerName: 'Daniel Okafor',
    customerEmail: 'daniel.okafor@example.com',
    subject: 'Where is my package?',
    body: 'My order was supposed to arrive last week but the tracking has not updated for 4 days. Could you check with the courier?',
    hoursAgo: 20,
  },
  {
    customerName: 'Emma Johansson',
    customerEmail: 'emma.j@example.com',
    subject: 'Question about upgrading my plan',
    body: 'I am wondering how upgrading from Basic to Pro works. Will I be charged the full price right away or only the difference?',
    hoursAgo: 28,
  },
  {
    customerName: 'Lucas Moreau',
    customerEmail: 'lucas.moreau@example.com',
    subject: 'Love the new dashboard',
    body: 'Just wanted to say the new analytics dashboard is great, thanks so much! One suggestion: it would be awesome to export the charts as PDF.',
    hoursAgo: 40,
  },
  {
    customerName: 'Aisha Rahman',
    customerEmail: 'aisha.rahman@example.com',
    subject: 'How do I turn on 2FA?',
    body: 'How can I enable two-factor authentication for my team account? I want to make our store more secure.',
    hoursAgo: 52,
  },
  {
    customerName: 'Michael Brown',
    customerEmail: 'm.brown@example.com',
    subject: 'Refund still not received',
    body: 'I requested a refund 10 days ago and I still have not received the money. I am really frustrated, this is the second time I am writing about it.',
    hoursAgo: 70,
    status: 'pending',
    reply: 'Hi Michael,\n\nI am sorry for the delay. I have escalated your refund to our billing team and will update you within 24 hours.\n\nBest regards,\nShopNest Support',
  },
  {
    customerName: 'Sofia Rossi',
    customerEmail: 'sofia.rossi@example.com',
    subject: 'Product page loading very slowly',
    body: 'Since yesterday our product pages take more than 10 seconds to load. Customers are complaining and some are not able to check out.',
    hoursAgo: 96,
    status: 'resolved',
    reply: 'Hi Sofia,\n\nThanks for reporting this. We identified a caching issue on our side and it has been fixed. Page load times are back to normal.\n\nBest regards,\nShopNest Support',
  },
  {
    customerName: 'Omar Haddad',
    customerEmail: 'omar.haddad@example.com',
    subject: 'Need invoice for last month',
    body: 'Where can I download the invoice for my November subscription payment? Our accountant needs it.',
    hoursAgo: 120,
    status: 'resolved',
    reply: 'Hi Omar,\n\nYou can download all invoices from Settings > Billing > Invoices.\n\nBest regards,\nShopNest Support',
  },
];

export async function buildSeedData() {
  const ai = createDemoProvider();
  const ago = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
  const articles = ARTICLES.map((a) => ({ id: crypto.randomUUID(), ...a, createdAt: ago(240), updatedAt: ago(240) }));

  let number = 1001;
  const tickets = [];
  for (const t of [...TICKETS].sort((a, b) => b.hoursAgo - a.hoursAgo)) {
    const triage = await ai.triage(t);
    const createdAt = ago(t.hoursAgo);
    const messages = [{ id: crypto.randomUUID(), author: 'customer', text: t.body, createdAt }];
    if (t.reply) messages.push({ id: crypto.randomUUID(), author: 'agent', text: t.reply, createdAt: ago(t.hoursAgo - 1) });
    tickets.push({
      id: crypto.randomUUID(),
      number: `TCK-${number++}`,
      customerName: t.customerName,
      customerEmail: t.customerEmail,
      subject: t.subject,
      body: t.body,
      status: t.status || 'open',
      ...triage,
      aiProvider: 'demo',
      messages,
      createdAt,
      updatedAt: t.reply ? ago(t.hoursAgo - 1) : createdAt,
    });
  }

  return { tickets, articles, nextTicketNumber: number };
}
