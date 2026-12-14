import nodemailer from "nodemailer";
import { DESTINATIONS, nameOf } from "../constants.js";

export const outbox = []; // filled only in tests
export const appUrl = () => process.env.APP_URL || "http://localhost:5173";

let transport;
/** Never throws: a mail problem must not undo a booking that succeeded. */
async function send(to, subject, text) {
  const { NODE_ENV, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;
  if (NODE_ENV === "test") return void outbox.push({ to, subject, text });
  if (!SMTP_HOST) {
    if (NODE_ENV === "production") console.error(`Email "${subject}" not sent: SMTP_HOST is not set.`);
    else console.log(`\n--- Email to ${to}: ${subject}\n${text}\n---\n`);
    return;
  }
  const port = Number(SMTP_PORT) || 587;
  transport ??= nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
  });
  try {
    await transport.sendMail({ from: MAIL_FROM || SMTP_USER, to, subject, text });
  } catch (err) {
    console.error(`Email "${subject}" failed:`, err.message);
  }
}

export const sendVerify = (user, token) =>
  send(
    user.email,
    "Confirm your email for Alloggio",
    `Hello ${user.username},

Confirm your email address to start booking:
${appUrl()}/verify-email?token=${token}

The link works for 24 hours. If you did not sign up, ignore this email.`
  );

export const sendReset = (user, token) =>
  send(
    user.email,
    "Reset your Alloggio password",
    `Hello ${user.username},

Choose a new password here:
${appUrl()}/reset-password?token=${token}

The link works for 1 hour. If you did not ask for this, ignore this email. Your password has not changed.`
  );

const BOOKING_SUBJECT = {
  confirmed: "Booking confirmed",
  changed: "New dates for your booking",
  cancelled: "Booking cancelled",
};

/** `booking` needs `user` and `hotel` populated. */
export function sendBooking(kind, booking) {
  const { hotel, user } = booking;
  const payment =
    kind === "cancelled"
      ? "There is nothing to pay."
      : `Total: BDT ${booking.total.toLocaleString("en-US")}, paid at the property.`;
  return send(
    user.email,
    `${BOOKING_SUBJECT[kind]}: ${booking.code}`,
    `${hotel.name}
${hotel.address}, ${nameOf(DESTINATIONS, hotel.city)}

Check-in: ${booking.checkIn}
Check-out: ${booking.checkOut}
Rooms: ${booking.rooms.map((room) => room.title).join(", ")}
${payment}

Your booking: ${appUrl()}/trips/${booking._id}`
  );
}

export const sendDecision = (owner, hotel) =>
  hotel.status === "approved"
    ? send(owner.email, `${hotel.name} is now live`, `Travelers can now find and book ${hotel.name}.\n\n${appUrl()}/host/${hotel._id}`)
    : send(
        owner.email,
        `${hotel.name} needs changes`,
        `We could not approve ${hotel.name} yet.\n\n${hotel.note}\n\nEdit it here and it goes back for review: ${appUrl()}/host/${hotel._id}`
      );
