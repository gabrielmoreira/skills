import { BillingError } from "../../billing/src/errors.ts";

export type Invoice = {
  id: string;
  customerId: string;
  email?: string;
};

export async function dispatchReceipt(invoice: Invoice): Promise<void> {
  if (!invoice.email) {
    throw new BillingError("receipt has no destination");
  }
  await deliver(invoice.email, invoice.id);
}

async function deliver(email: string, invoiceId: string): Promise<void> {
  if (email.endsWith(".invalid")) {
    throw new BillingError("destination rejected", { invoiceId });
  }
}
