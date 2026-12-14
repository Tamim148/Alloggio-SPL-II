import Hotel from "../models/Hotel.js";
import Review from "../models/Review.js";

/** Recalculates a property's average. `hotel` must be an ObjectId: aggregations do not cast strings. */
export async function updateRating(hotel) {
  const [row] = await Review.aggregate([
    { $match: { hotel } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  await Hotel.updateOne(
    { _id: hotel },
    { ratingAvg: row ? Math.round(row.avg * 10) / 10 : 0, ratingCount: row?.count ?? 0 }
  );
}
