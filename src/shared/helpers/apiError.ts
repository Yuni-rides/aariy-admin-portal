/** The API's own message when there is one, else `fallback`. */
export const apiErrorMessage = (err: unknown, fallback = "Something went wrong"): string => {
  const e = err as { response?: { data?: { message?: string | string[] } }; message?: string };
  const message = e?.response?.data?.message;
  if (Array.isArray(message)) return message.join(", ");
  return message || e?.message || fallback;
};
