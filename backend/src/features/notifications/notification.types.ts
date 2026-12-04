export interface OrderAlert {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  text: string;
}

export interface AlertChannel {
  readonly name: 'callmebot' | 'cloud';
  isConfigured(): boolean;
  send(alert: OrderAlert): Promise<void>;
}
