import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const now = new Date()
  const days = (n) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000)

  const data = [
    { type: 'deposit', amount: 1500.0, note: 'Initial funding', date: days(30) },
    { type: 'withdrawal', amount: 120.5, note: 'Brokerage fee', date: days(25) },
    { type: 'deposit', amount: 650.0, note: 'Monthly contribution', date: days(10) },
    { type: 'withdrawal', amount: 200.0, note: 'Rebalancing transfer', date: days(3) },
  ]

  for (const t of data) {
    await prisma.transaction.create({ data: t })
  }
  console.log(`Seeded ${data.length} transactions`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
