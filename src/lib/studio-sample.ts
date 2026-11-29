// Sample business numbers shown only in the demo studio (always labelled "Sample").
// Real creators see real numbers only (spec section 6-1).
export const overviewSample = {
  price: 3.99,
  months: ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"],
  members: [612, 744, 903, 1021, 1198, 1284],
  /** Photos per day over the last 7 days (oldest first). */
  dailyPhotos: [40, 43, 47, 44, 46, 49, 43],
  photosByChallenge: { comfort: 1840, walk: 1215, note: 702 } as Record<string, number>,
  votes: { walk: 412, note: 287 } as Record<string, number>,
};
