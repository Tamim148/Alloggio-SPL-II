import axios from "axios";

// `amenities=a&amenities=b`, which is how the API reads lists.
export const api = axios.create({ baseURL: "/api", paramsSerializer: { indexes: null } });

export const messageOf = (err) =>
  err.response?.data?.message ?? "We could not reach Alloggio. Check your connection and try again.";
