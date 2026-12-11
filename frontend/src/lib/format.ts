export const money = (value: number | null | undefined) =>
  value == null ? '—' : `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const label = (value: string) => value.replace(/_/g, ' ');

export const dateTime = (value: string) => new Date(value).toLocaleString();

export const newIdempotencyKey = () =>
  // randomUUID only exists in secure contexts; plain http on a LAN address is not one
  crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
