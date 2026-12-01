import React from 'react';
import { ORDER_STATUS_LABEL } from '@/lib/qikink';
import { Order } from '@/lib/types';

export const STATUS_STYLE: Record<Order['status'], string> = {
  placed: 'bg-sand text-ink',
  qikink_submitted: 'bg-honey-soft text-honey-deep',
  printing: 'bg-honey-soft text-honey-deep',
  shipped: 'bg-[#e8eefc] text-[#2d4fb3]',
  delivered: 'bg-leaf-soft text-leaf',
  cancelled: 'bg-ember-soft text-ember',
};

export function StatusBadge({ status }: { status: Order['status'] }) {
  return <span className={`chip shrink-0 ${STATUS_STYLE[status]}`}>{ORDER_STATUS_LABEL[status]}</span>;
}
