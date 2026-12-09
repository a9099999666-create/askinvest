import { PageTitle } from "@/components/admin/PageTitle";
import { requirePageAccess } from "@/lib/auth/guard";
import { loadCrmStats } from "@/lib/crm/stats";
import { leadStageLabel } from "@/lib/crm/stages";

export const dynamic = "force-dynamic";

const channelLabel: Record<string, string> = {
  telegram: "Telegram",
  max: "MAX",
  whatsapp: "WhatsApp",
  test: "Тест",
};

function formatDuration(seconds: number | null) {
  if (seconds == null || Number.isNaN(seconds)) return "нет данных";
  const minutes = Math.round(seconds / 60);
  if (minutes < 1) return `${Math.round(seconds)} сек`;
  if (minutes < 120) return `${minutes} мин`;
  return `${Math.round(minutes / 60)} ч`;
}

export default async function StatsPage() {
  await requirePageAccess("leads");
  const stats = await loadCrmStats(30);

  if (stats.total === 0) {
    return (
      <div>
        <PageTitle title="Статистика" />
        <p className="mt-6 rounded-2xl bg-white/80 p-6 text-ink/60">
          Пока нет записей CRM. Цифры появятся после первых заявок с сайта или из
          мессенджеров.
        </p>
      </div>
    );
  }

  const operatorShare =
    stats.threads > 0
      ? Math.round((stats.handedToOperator / stats.threads) * 100)
      : 0;

  return (
    <div>
      <PageTitle title="Статистика" />
      <p className="mt-2 text-sm text-ink/55">
        Только подтверждённые записи CRM за выбранный период ({stats.days} дней для динамики).
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Обращений" value={String(stats.total)} />
        <StatCard
          label="Передано оператору"
          value={stats.threads ? `${operatorShare}%` : "нет данных"}
          hint={
            stats.threads
              ? `${stats.handedToOperator} из ${stats.threads} диалогов`
              : undefined
          }
        />
        <StatCard
          label="Первый ответ"
          value={formatDuration(stats.avgFirstReplySeconds)}
        />
        <StatCard
          label="Диалогов"
          value={String(stats.threads)}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel title="По каналам">
          {stats.byChannel.length === 0 ? (
            <Empty />
          ) : (
            stats.byChannel.map((row) => (
              <Row
                key={row.channel}
                label={channelLabel[row.channel] || row.channel}
                value={Number(row.value)}
              />
            ))
          )}
        </Panel>
        <Panel title="По статусам">
          {stats.byStage.length === 0 ? (
            <Empty />
          ) : (
            stats.byStage.map((row) => (
              <Row
                key={row.stage}
                label={leadStageLabel(row.stage)}
                value={Number(row.value)}
              />
            ))
          )}
        </Panel>
        <Panel title="По источникам">
          {stats.bySource.length === 0 ? (
            <Empty />
          ) : (
            stats.bySource.map((row) => (
              <Row key={row.source} label={row.source} value={row.value} />
            ))
          )}
        </Panel>
        <Panel title="Динамика">
          {stats.daily.length === 0 ? (
            <Empty />
          ) : (
            stats.daily.map((row) => (
              <Row key={row.day} label={row.day} value={row.value} />
            ))
          )}
        </Panel>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl bg-white/80 p-4">
      <div className="text-sm text-ink/50">{label}</div>
      <div className="mt-1 font-display text-3xl font-semibold text-ink">{value}</div>
      {hint ? <div className="mt-1 text-xs text-ink/45">{hint}</div> : null}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[28px] bg-white/80 p-5">
      <h2 className="font-semibold text-ink">{title}</h2>
      <div className="mt-3 space-y-2">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="truncate text-ink/70">{label}</span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  );
}

function Empty() {
  return <p className="text-sm text-ink/45">Нет данных.</p>;
}
