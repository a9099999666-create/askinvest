export const leadStages = [
  { id: "new", title: "Новая" },
  { id: "in_progress", title: "В работе" },
  { id: "waiting_client", title: "Ждём клиента" },
  { id: "done", title: "Завершена" },
  { id: "closed", title: "Закрыта" },
] as const;

export function leadStageLabel(stage: string) {
  return leadStages.find((item) => item.id === stage)?.title || stage;
}
