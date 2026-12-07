import { Decimal } from 'decimal.js'

export const CommercialDecimal = Decimal.clone({ precision: 60, rounding: Decimal.ROUND_HALF_UP })
export const MAX_COMMERCIAL_MONEY = '9000000000000'
export function commercialMoney(value: Decimal.Value): number {
  const rounded = new CommercialDecimal(value).toDecimalPlaces(2)
  if (!rounded.isFinite() || rounded.abs().gt(MAX_COMMERCIAL_MONEY)) throw new Error('Importe fuera del límite comercial.')
  return rounded.toNumber()
}
export function commercialLine(price: number, quantity = 1): number {
  if (!Number.isFinite(price) || price < 0 || !Number.isSafeInteger(quantity) || quantity <= 0) throw new Error('Importe o cantidad inválidos.')
  return commercialMoney(new CommercialDecimal(price).mul(quantity))
}
export function commercialSum(values: readonly number[]): number {
  return commercialMoney(values.reduce((sum, value) => sum.plus(value), new CommercialDecimal(0)))
}
