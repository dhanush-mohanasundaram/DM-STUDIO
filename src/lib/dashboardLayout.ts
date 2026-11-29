export type DashboardWidgetId =
  | 'execution'
  | 'upcoming'
  | 'capture'
  | 'systems'
  | 'intelligence';

export interface DashboardLayout {
  order: DashboardWidgetId[];
  hidden: DashboardWidgetId[];
  wide: DashboardWidgetId[];
}

export const dashboardWidgetIds: DashboardWidgetId[] = [
  'execution',
  'upcoming',
  'capture',
  'systems',
  'intelligence',
];

export const defaultDashboardLayout: DashboardLayout = {
  order: [...dashboardWidgetIds],
  hidden: [],
  wide: [],
};

const STORAGE_KEY = 'dm-studio.dashboard-layout.v1';

function isWidgetId(value: unknown): value is DashboardWidgetId {
  return dashboardWidgetIds.some((id) => id === value);
}

function isWidgetList(value: unknown): value is DashboardWidgetId[] {
  return Array.isArray(value) && value.every(isWidgetId) && new Set(value).size === value.length;
}

function isDashboardLayout(value: unknown): value is DashboardLayout {
  if (typeof value !== 'object' || value === null) return false;
  const layout = value as Record<string, unknown>;
  const { order, hidden, wide } = layout;
  return (
    isWidgetList(order) &&
    order.length === dashboardWidgetIds.length &&
    dashboardWidgetIds.every((id) => order.includes(id)) &&
    isWidgetList(hidden) &&
    hidden.every((id) => order.includes(id)) &&
    isWidgetList(wide) &&
    wide.every((id) => order.includes(id))
  );
}

export function readDashboardLayout(storage: Pick<Storage, 'getItem'>): DashboardLayout {
  const serialized = storage.getItem(STORAGE_KEY);
  if (serialized === null) {
    return {
      order: [...defaultDashboardLayout.order],
      hidden: [],
      wide: [],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new Error('Saved dashboard layout is unreadable. Your preferences were not changed.');
  }

  if (!isDashboardLayout(parsed)) {
    throw new Error('Saved dashboard layout is invalid. Your preferences were not changed.');
  }
  return parsed;
}

export function writeDashboardLayout(
  storage: Pick<Storage, 'setItem'>,
  layout: DashboardLayout,
): void {
  if (!isDashboardLayout(layout)) {
    throw new Error('Dashboard layout is invalid and was not saved.');
  }
  storage.setItem(STORAGE_KEY, JSON.stringify(layout));
}
