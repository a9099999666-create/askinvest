function parseIds(raw: string | undefined) {
  return new Set(
    (raw || "")
      .split(/[,\s]+/)
      .map((id) => id.trim())
      .filter(Boolean),
  );
}

export function operatorTelegramIds() {
  const ids = parseIds(process.env.OPERATOR_TELEGRAM_IDS);
  for (const id of parseIds(process.env.TELEGRAM_OWNER_IDS)) ids.add(id);
  return ids;
}

export function isOperatorTelegramId(id: string | number | undefined | null) {
  if (id == null || id === "") return false;
  return operatorTelegramIds().has(String(id));
}

export function operatorsConfigured() {
  return operatorTelegramIds().size > 0;
}
