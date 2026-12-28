import Joi from "joi";
import mongoose from "mongoose";
import { AMENITIES, DESTINATIONS, LIMITS, SORTS, TYPES, slugs } from "../constants.js";
import { addDays, countNights, today } from "../services/dates.js";
import { createError } from "../services/errors.js";

const validate = (source) => (schema) => (req, res, next) => {
  const { value, error } = schema.validate(req[source] ?? {}, {
    stripUnknown: true,
    errors: { wrap: { label: false } },
  });
  if (error) return next(createError(400, error.details[0].message));
  req.valid = value; // routes read this, never req.body
  next();
};
export const body = validate("body");
export const query = validate("query");

export function checkId(req, res, next, id) {
  next(mongoose.isObjectIdOrHexString(id) ? undefined : createError(404, "Not found."));
}

const id = Joi.string().hex().length(24);
const text = (max) => Joi.string().trim().max(max);
const slug = (list) => Joi.string().valid(...slugs(list));
// A query parameter may arrive as one value or as several.
const slugList = (list) => Joi.array().items(slug(list)).single().unique();

const username = Joi.string()
  .trim()
  .min(3)
  .max(30)
  .pattern(/^[^@<>]+$/)
  .messages({ "string.pattern.base": "Username cannot contain @, < or >." })
  .label("Username");
const email = Joi.string().trim().lowercase().max(254).email({ tlds: false }).label("Email");
const password = Joi.string()
  .min(8)
  .max(72, "utf8") // bcrypt ignores everything after 72 bytes
  .label("Password");
const date = Joi.string().custom((value, helpers) => {
  const real = /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && addDays(value, 0) === value;
  return real ? value : helpers.message("Please enter a valid date.");
});

const checkStay = (value, helpers) => {
  const { checkIn, checkOut } = value;
  if (!checkIn && !checkOut) return value;
  if (!checkIn || !checkOut) return helpers.message("Choose both a check-in and a check-out date.");
  if (checkIn < today()) return helpers.message("Check-in cannot be in the past.");
  if (checkIn > addDays(today(), LIMITS.maxDaysAhead)) return helpers.message("Stays can be booked up to one year ahead.");
  const nights = countNights(checkIn, checkOut);
  if (nights < 1) return helpers.message("Check-out must be after check-in.");
  if (nights > LIMITS.maxNights) return helpers.message(`A stay can be up to ${LIMITS.maxNights} nights.`);
  return value;
};

const checkRoomCount = (value, helpers) =>
  value.rooms.reduce((sum, room) => sum + room.quantity, 0) > LIMITS.maxRoomsPerBooking
    ? helpers.message(`You can book up to ${LIMITS.maxRoomsPerBooking} rooms at once.`)
    : value;

export const schemas = {
  register: Joi.object({ username: username.required(), email: email.required(), password: password.required() }),
  login: Joi.object({
    login: text(254).required().label("Username or email"),
    password: Joi.string().max(200).required().label("Password"),
  }),
  token: Joi.object({ token: Joi.string().hex().length(64).required() }),
  email: Joi.object({ email: email.required() }),
  reset: Joi.object({ token: Joi.string().hex().length(64).required(), password: password.required() }),
  account: Joi.object({
    username,
    currentPassword: Joi.string().max(200).allow(""),
    newPassword: password,
  }).or("username", "newPassword"),

  search: Joi.object({
    q: text(80).allow(""),
    type: slugList(TYPES),
    amenities: slugList(AMENITIES),
    rating: Joi.number().min(1).max(5),
    featured: Joi.boolean(),
    min: Joi.number().min(0),
    max: Joi.number().min(0),
    checkIn: date,
    checkOut: date,
    guests: Joi.number().integer().min(1).max(LIMITS.maxGuests).default(1),
    rooms: Joi.number().integer().min(1).max(LIMITS.maxRoomsPerBooking).default(1),
    sort: slug(SORTS).default("recommended"),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(50).default(20),
  }).custom(checkStay),
  dates: Joi.object({ checkIn: date, checkOut: date }).custom(checkStay),

  hotel: Joi.object({
    name: text(80).min(3).required().label("Name"),
    type: slug(TYPES).required().label("Type"),
    city: slug(DESTINATIONS).required().label("Destination"),
    address: text(200).required().label("Address"),
    distance: Joi.number().min(0).max(100).required().label("Distance from centre"),
    desc: text(3000).min(30).required().label("Description"),
    amenities: slugList(AMENITIES).default([]),
  }),
  room: Joi.object({
    title: text(80).required().label("Room name"),
    desc: text(500).allow("").default("").label("Description"),
    price: Joi.number().integer().min(1).max(1_000_000).required().label("Price"),
    maxPeople: Joi.number().integer().min(1).max(20).required().label("Sleeps"),
    roomNumbers: Joi.array()
      .items(text(10).min(1))
      .min(1)
      .max(200)
      .unique()
      .required()
      .messages({ "array.unique": "Each room number can only be listed once.", "array.min": "Add at least one room number." })
      .label("Room numbers"),
  }),
  photo: Joi.object({ photo: Joi.string().max(300).required() }),

  booking: Joi.object({
    hotel: id.required(),
    checkIn: date.required(),
    checkOut: date.required(),
    guests: Joi.number().integer().min(1).max(LIMITS.maxGuests).required(),
    rooms: Joi.array()
      .items(
        Joi.object({
          room: id.required(),
          quantity: Joi.number().integer().min(1).max(LIMITS.maxRoomsPerBooking).required(),
        })
      )
      .min(1)
      .unique("room")
      .required(),
    expectedTotal: Joi.number().integer().required(),
    contact: Joi.object({
      name: text(80).min(2).required().label("Guest name"),
      phone: Joi.string()
        .trim()
        .pattern(/^\+?[\d\s-]{6,20}$/)
        .required()
        .messages({ "string.pattern.base": "Enter a phone number the property can call." })
        .label("Phone"),
    }).required(),
    requests: text(500).allow("").default("").label("Requests"),
  })
    .custom(checkStay)
    .custom(checkRoomCount),
  newDates: Joi.object({ checkIn: date.required(), checkOut: date.required() }).custom(checkStay),
  review: Joi.object({
    rating: Joi.number().integer().min(1).max(5).required().label("Rating"),
    comment: text(1000).allow("").default("").label("Comment"),
  }),

  advisor: Joi.object({
    text: text(1000).required().label("Your message"),
    page: text(300).allow("").default(""), // where in the site they are, for "this place"
  }),

  moderation: Joi.object({
    status: Joi.string().valid("approved", "rejected"),
    note: text(500).allow(""),
    featured: Joi.boolean(),
  }).min(1),
  list: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    status: Joi.string().valid("pending", "approved", "rejected"),
    q: text(80).allow(""),
  }),
};
