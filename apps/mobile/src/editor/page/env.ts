/** True in a released build's web pages; Metro inlines `NODE_ENV`. */
export const isProduction = process.env.NODE_ENV === "production";
