export const stateCodes = {
  Delhi: 'DL',
  Gujarat: 'GJ',
  Karnataka: 'KA',
  Kerala: 'KL',
  Maharashtra: 'MH',
  Rajasthan: 'RJ',
  'Tamil Nadu': 'TN',
  Telangana: 'TG',
  'Uttar Pradesh': 'UP',
  'West Bengal': 'WB',
}
export const states = Object.keys(stateCodes)
export const statuses = ['Active', 'Amalgamated', 'Strike Off', 'Under Liquidation'] as const
export interface Company {
  cin: string
  name: string
  aliases: string[]
  state: string
  date: string
  status: string
  capital: number
}
export type Filters = { state: string; status: string }
export function matches(c: Company, f: Filters) {
  return (!f.state || c.state === f.state) && (!f.status || c.status === f.status)
}
