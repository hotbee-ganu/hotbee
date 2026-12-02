import { Order, OrderTimelineStep } from './types';

/**
 * Client-safe Qikink helpers only.
 * All API calls live in lib/qikink-server.ts (server-only) and are reached
 * through /api/orders and /api/orders/sync - the credentials are never shipped
 * to the browser.
 */

export const ORDER_STATUS_LEVEL: Record<Order['status'], number> = {
  placed: 1,
  qikink_submitted: 2,
  printing: 3,
  shipped: 4,
  delivered: 5,
  cancelled: -1,
};

export const ORDER_STATUS_LABEL: Record<Order['status'], string> = {
  placed: 'Placed',
  qikink_submitted: 'Sent to Qikink',
  printing: 'Printing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const generateQikinkTimeline = (order: Order): OrderTimelineStep[] => {
  const currentLevel = ORDER_STATUS_LEVEL[order.status] || 1;

  return [
    {
      status: 'placed',
      label: order.paymentStatus === 'paid' ? 'Order placed & payment received' : 'Order placed (cash on delivery)',
      date: new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      completed: currentLevel >= 1,
      current: currentLevel === 1,
    },
    {
      status: 'qikink_submitted',
      label: 'Sent to our print studio',
      date: undefined,
      completed: currentLevel >= 2,
      current: currentLevel === 2,
    },
    {
      status: 'printing',
      label: 'Printing & quality check',
      date: undefined,
      completed: currentLevel >= 3,
      current: currentLevel === 3,
    },
    {
      status: 'shipped',
      label: order.courierName ? `Shipped with ${order.courierName}` : 'Shipped',
      date: currentLevel >= 4 && order.trackingNumber ? `Tracking no. ${order.trackingNumber}` : undefined,
      completed: currentLevel >= 4,
      current: currentLevel === 4,
    },
    {
      status: 'delivered',
      label: 'Delivered',
      date: currentLevel >= 5 ? undefined : `Usually ${order.estimatedDelivery} after dispatch`,
      completed: currentLevel >= 5,
      current: currentLevel === 5,
    },
  ];
};
