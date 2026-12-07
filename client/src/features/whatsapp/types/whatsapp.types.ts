export type CheckoutPreferences = { payment?: 'Efectivo' | 'Transferencia'; delivery?: 'Retiro en el local' | 'Envío a domicilio'; notes?: string }

export type WhatsAppCheckoutItem = {
  kind?: 'PRODUCT' | 'BUNDLE'
  components?: readonly { name: string; quantity: number }[]
  name: string
  unitPrice: number
  lineTotal: number
  quantity: number
}

export type WhatsAppProductInquiry = {
  slug?: string
  name: string
  price: number
  availabilityStatus: WhatsAppInquiryAvailability
}

export type WhatsAppInquiryAvailability = 'in_stock' | 'out_of_stock' | 'on_order'
