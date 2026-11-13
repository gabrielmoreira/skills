export type BillingErrorOptions = {
  code?: string;
  customerId?: string;
  invoiceId?: string;
};

export class BillingError extends Error {
  readonly code?: string;
  readonly customerId?: string;
  readonly invoiceId?: string;

  constructor(message: string, options: BillingErrorOptions = {}) {
    super(message, { cause: options });
    this.code = options.code;
    this.customerId = options.customerId;
    this.invoiceId = options.invoiceId;
  }
}
