export type Order = { id: string; totalCents: number; currencyCode: string };

export type CheckoutPorts = {
  fetchOrder(id: string): Promise<Order>;
  persistOrder(order: Order): Promise<void>;
  persistAudit(entry: { orderId: string; totalCents: number }): Promise<void>;
  publish(event: { kind: "checked_out"; orderId: string }): Promise<void>;
};

export class CheckoutService {
  private readonly ports: CheckoutPorts;

  constructor(ports: CheckoutPorts) {
    this.ports = ports;
  }

  async checkout(orderId: string) {
    const fetched = await this.ports.fetchOrder(orderId);
    const order = this.mapOrder(fetched);
    await this.ports.persistOrder(order);
    await this.ports.persistAudit({ orderId: order.id, totalCents: order.totalCents });
    await this.ports.publish({ kind: "checked_out", orderId: order.id });
    return this.buildCheckoutResponse(order);
  }

  private mapOrder(order: Order): Order {
    return { ...order, currencyCode: order.currencyCode.toUpperCase() };
  }

  private buildCheckoutResponse(order: Order) {
    return { orderId: order.id, total: this.formatMoney(order) };
  }

  private formatMoney(order: Order): string {
    return new Intl.NumberFormat("en", { style: "currency", currency: order.currencyCode }).format(order.totalCents / 100);
  }
}
